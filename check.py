import paramiko
import threading

# List of lab PCs (replace with real IPs or hostnames)
hosts = [
    "10.118.107.115"

]

username = "rook"       # username on client PCs
password = "rook"   # or use SSH keys for better security
command = "ifconfig"             # test command

def run_command(host, command):
    try:
        ssh = paramiko.SSHClient()
        ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        ssh.connect(host, username=username, password=password, timeout=5)

        stdin, stdout, stderr = ssh.exec_command(command)
        output = stdout.read().decode()
        error = stderr.read().decode()

        print(f"\n--- {host} ---")
        if output:
            print("Output:\n", output)
        if error:
            print("Error:\n", error)

        ssh.close()
    except Exception as e:
        print(f"[!] Could not connect to {host}: {e}")

# Run on all hosts in parallel
threads = []
for host in hosts:
    t = threading.Thread(target=run_command, args=(host, command))
    t.start()
    threads.append(t)

for t in threads:
    t.join()
