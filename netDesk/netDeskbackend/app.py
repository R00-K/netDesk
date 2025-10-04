# server.py
from flask import Flask, Response, request, jsonify
from flask_cors import CORS
import subprocess
import ipaddress
import json
import queue
from concurrent.futures import ThreadPoolExecutor, as_completed
import threading
import paramiko
from datetime import datetime
import time

app = Flask(__name__)
CORS(app)

# -------------------------
# Global configuration
# -------------------------
USERNAME = "rook"
PASSWORD = "rook"
LOG_FILE = "/home/godwin/Desktop/LabSSH/netDesk/netDeskbackend/execution_log.txt"

# Shared structures
scan_queue = queue.Queue()
live_hosts = set()           # hosts discovered as alive during scans
live_hosts_lock = threading.Lock()
command_lock = threading.Lock()  # prevent race conditions when writing results/logs

# -------------------------
# Utility: ping
# -------------------------
def ping(ip):
    try:
        result = subprocess.run(
            ["ping", "-c", "1", "-W", "1", str(ip)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )
        return result.returncode == 0
    except Exception:
        return False

# -------------------------
# Worker used by the scanner
# -------------------------
def scan_worker(ip):
    if ping(ip):
        # Add to queue and to live_hosts set
        scan_queue.put(str(ip))
        with live_hosts_lock:
            live_hosts.add(str(ip))
        # Debug print (optional)
        print("Discovered:", str(ip))


# -------------------------
# SSH Command runner (thread-safe)
# -------------------------
def run_command_on_host(host, command, results_dict):
    """
    Runs `command` via SSH on `host` using the global USERNAME/PASSWORD.
    Writes to results_dict[host] and appends to LOG_FILE. Uses command_lock
    to avoid racing on file writes.
    """
    try:
        ssh = paramiko.SSHClient()
        ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        ssh.connect(host, username=USERNAME, password=PASSWORD, timeout=8)
        
        uses_sudo = False
        cmd_to_run = command
        if command.strip().startswith("sudo "):
            print(command)
            uses_sudo = True
            # -S : read password from stdin
            # -p "" : set empty prompt (so we don't need to parse it)
            # Keep the rest of the command after sudo
            cmd_to_run = "sudo -S -p '' " + command.strip()[5:]
            get_pty = uses_sudo
            
        if uses_sudo:
            stdin, stdout, stderr = ssh.exec_command(cmd_to_run, get_pty=get_pty, timeout=30)
            try:
                # Send password and newline
                stdin.write(PASSWORD + "\n")
                stdin.flush()
            except Exception:
                # best-effort: continue and read outputs (error will show in stderr)
                pass
        else:
            stdin, stdout, stderr = ssh.exec_command(command)
        output = stdout.read().decode().strip()
        error = stderr.read().decode().strip()

        ssh.close()

        status = "Success" if not error else "Error"

        # Store results in the provided dict
        with command_lock:
            results_dict[host] = {"status": status, "output": output, "error": error}

            # Append to log file
            with open(LOG_FILE, "a") as f:
                f.write(f"\n--- {host} ---\nTime: {datetime.now()}\n")
                f.write(f"Status: {status}\n")
                if output:
                    f.write(f"Output:\n{output}\n")
                if error:
                    f.write(f"Error:\n{error}\n")

        print(f"[{host}] {status}")

    except Exception as e:
        with command_lock:
            results_dict[host] = {"status": "Connection Failed", "output": "", "error": str(e)}
            with open(LOG_FILE, "a") as f:
                f.write(f"\n--- {host} ---\nTime: {datetime.now()}\n")
                f.write("Status: Connection Failed\n")
                f.write(f"Error: {e}\n")
        print(f"[!] Could not connect to {host}: {e}")


# -------------------------
# SSE scan endpoint
# -------------------------
@app.route("/scan_stream")
def scan_stream():
    subnet = ipaddress.ip_network("172.25.0.0/24", strict=False)

    def generate():
        # clear previous queue items (if any)
        while not scan_queue.empty():
            try:
                scan_queue.get_nowait()
            except queue.Empty:
                break

        # Limit concurrency for pinging
        with ThreadPoolExecutor(max_workers=50) as executor:
            futures = [executor.submit(scan_worker, ip) for ip in subnet.hosts()]

            # Stream results while tasks are running or queue has items
            while any(not f.done() for f in futures) or not scan_queue.empty():
                try:
                    ip = scan_queue.get(timeout=0.5)
                    yield f"data: {json.dumps({'ip': ip})}\n\n"
                except queue.Empty:
                    # keep-alive comment for SSE
                    yield ": keep-alive\n\n"

            # Drain any remaining items
            while not scan_queue.empty():
                ip = scan_queue.get_nowait()
                yield f"data: {json.dumps({'ip': ip})}\n\n"

            # final done event
            yield "event: done\ndata: {}\n\n"

    return Response(generate(), mimetype="text/event-stream")


# -------------------------
# Command endpoint
# -------------------------
@app.route("/command", methods=["POST"])
def command_endpoint():
    print("getting command")
    """
    Accepts JSON:
      {
        "command": "whoami",
        "hosts": ["172.25.0.5", "172.25.0.8"]   # optional; if omitted, uses current live_hosts
      }
    Returns JSON with per-host results after running the command in parallel.
    """
    body = request.get_json(force=True, silent=True)
    if not body or "command" not in body:
        return jsonify({"error": "Please provide JSON with a 'command' field"}), 400

    command = body["command"]
    requested_hosts = body.get("hosts")

    # Determine target hosts
    if requested_hosts and isinstance(requested_hosts, list) and len(requested_hosts) > 0:
        targets = requested_hosts
    else:
        # use currently known live hosts (snapshot)
        with live_hosts_lock:
            targets = list(live_hosts)

    if not targets:
        return jsonify({"error": "No target hosts provided and no live hosts available."}), 400

    results = {}  # per-request results container

    # Run command in parallel on targets
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = {executor.submit(run_command_on_host, host, command, results): host for host in targets}

        # Wait for all to finish (we could stream results too, but returning JSON for now)
        for fut in as_completed(futures):
            pass  # results are populated by run_command_on_host into `results`

    return jsonify({"command": command, "results": results})


# -------------------------
# Optional helper endpoint
# -------------------------
@app.route("/live_hosts", methods=["GET"])
def get_live_hosts():
    with live_hosts_lock:
        return jsonify({"live_hosts": sorted(list(live_hosts))})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, threaded=True)

