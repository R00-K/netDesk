import paramiko
import threading
from datetime import datetime

# -------------------------
# Configuration
# -------------------------
hosts = [
    "172.25.0.1",
    "172.25.0.2",
    "172.25.0.3",
    "172.25.0.4",
    "172.25.0.5",
    "172.25.0.6",
    "172.25.0.7",
    "172.25.0.8",
    "172.25.0.9",
    "172.25.0.10",
    "172.25.0.11",
    "172.25.0.12",
    "172.25.0.13"
    # add up to 50+ hosts
]

username = "rook"
password = "rook"
command = "whoami"  # replace with any command/software install

results = {}
lock = threading.Lock()  # prevent race conditions
log_file = "/home/godwin/Desktop/LabSSH/netDesk/netDeskbackend/execution_log.txt"

# -------------------------
# Function to run commands
# -------------------------
def run_command(host, command):
    try:
        ssh = paramiko.SSHClient()
        ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        ssh.connect(host, username=username, password=password, timeout=5)

        stdin, stdout, stderr = ssh.exec_command(command)
        output = stdout.read().decode().strip()
        error = stderr.read().decode().strip()

        ssh.close()

        status = "Success" if not error else "Error"

        with lock:
            results[host] = {"status": status, "output": output, "error": error}

        # Log immediately
        with open(log_file, "a") as f:
            f.write(f"\n--- {host} ---\nTime: {datetime.now()}\n")
            f.write(f"Status: {status}\n")
            if output: f.write(f"Output:\n{output}\n")
            if error: f.write(f"Error:\n{error}\n")

        print(f"[{host}] {status}")

    except Exception as e:
        with lock:
            results[host] = {"status": "Connection Failed", "output": "", "error": str(e)}
        with open(log_file, "a") as f:
            f.write(f"\n--- {host} ---\nTime: {datetime.now()}\n")
            f.write(f"Status: Connection Failed\nError: {e}\n")
        print(f"[!] Could not connect to {host}: {e}")

# -------------------------
# Run commands in parallel
# -------------------------
def drive():
    threads = []
    for host in hosts:
        t = threading.Thread(target=run_command, args=(host, command))
        t.start()
        threads.append(t)

    for t in threads:
        t.join()

# -------------------------
# Main execution
# -------------------------
if __name__ == "__main__":
    # Clear old log file
    open(log_file, "w").close()

    # Execute commands
    drive()

    # Print summary
    print("\n===== Execution Summary =====")
    for host, res in results.items():
        print(f"{host}: {res['status']}")
