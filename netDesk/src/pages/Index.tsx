import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScanButton } from "@/components/ScanButton";
import { NodeCard } from "@/components/NodeCard";
import { DeviceGrid } from "@/components/DeviceGrid";
import { CommandTerminal } from "@/components/CommandTerminal";
import { NodeTerminal } from "@/components/NodeTerminal";
import { Activity } from "lucide-react";
import { toast } from "sonner";

interface Node {
  id: string;
  ip: string;
  hostname: string;
  status: string;
  timestamp: string;
  executed?: boolean;
}

interface Device {
  id: string;
  name: string;
  ip: string;
  mac: string;
  status: 'online' | 'offline';
  type: string;
}

const Index = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [activeNodes, setActiveNodes] = useState<Node[]>([]);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [isExecutingCommand, setIsExecutingCommand] = useState(false);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [showNodeTerminal, setShowNodeTerminal] = useState(false);
  const [devices] = useState<Device[]>([
    {
      id: 'dev-001',
      name: 'MainServer',
      ip: '192.168.1.100',
      mac: 'A4:5E:60:E8:2F:01',
      status: 'online',
      type: 'Server',
    },
    {
      id: 'dev-002',
      name: 'WorkStation-Alpha',
      ip: '192.168.1.105',
      mac: 'B2:4F:71:D9:3A:12',
      status: 'online',
      type: 'Desktop',
    },
    {
      id: 'dev-003',
      name: 'SecurityNode',
      ip: '192.168.1.150',
      mac: 'C3:6A:82:EA:4B:23',
      status: 'offline',
      type: 'Security',
    },
    {
      id: 'dev-004',
      name: 'IoT-Hub',
      ip: '192.168.1.200',
      mac: 'D4:7B:93:FB:5C:34',
      status: 'online',
      type: 'IoT',
    },
  ]);

  const handleScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    setActiveNodes([]);
    setScanCompleted(false);
    setShowTerminal(false);
    setIsExecutingCommand(false);
    toast.info("Initiating network scan...");

    const eventSource = new EventSource("http://localhost:5000/scan_stream");

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { ip: string };
        const discoveredNode: Node = {
          id: data.ip,
          ip: data.ip,
          hostname: data.ip,
          status: 'active',
          timestamp: new Date().toISOString(),
          executed: false,
        };

        setActiveNodes((previousNodes) => {
          const alreadyExists = previousNodes.some((node) => node.id === discoveredNode.id);
          if (alreadyExists) return previousNodes;
          toast.success(`Discovered node: ${discoveredNode.hostname}`);
          return [...previousNodes, discoveredNode];
        });
      } catch (error) {
        console.error('Failed to parse scan event', error);
      }
    };

    eventSource.addEventListener('done', () => {
      eventSource.close();
      setIsScanning(false);
      setScanCompleted(true);
      toast.success("Network scan complete");
    });

    eventSource.onerror = (error) => {
      console.error('Scan stream error', error);
      eventSource.close();
      setIsScanning(false);
      toast.error("Network scan error");
    };
  };

  const handleCommand = (command: string) => {
    toast.info(`Command sent: ${command}`);
    setIsExecutingCommand(true);

    void fetch('http://localhost:5000/command', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ command }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          throw new Error(text || `Request failed with ${res.status}`);
        }
        return res.json().catch(() => ({}));
      })
      .then(() => {
        setIsExecutingCommand(false);
        toast.success('Command executed successfully on system');
      })
      .catch((err) => {
        console.error('Command execution failed', err);
        setIsExecutingCommand(false);
        toast.error('Command execution failed');
      });
  };

  const handleNodeTerminalClick = (node: Node) => {
    setSelectedNode(node);
    setShowNodeTerminal(true);
  };

  const handleNodeCommand = async (command: string, nodeIp: string) => {
    try {
      const response = await fetch('http://localhost:5000/command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          command,
          hosts: [nodeIp]
        }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || `Request failed with ${response.status}`);
      }

      const result = await response.json();
      console.log(result);
      
      // Update the node's executed status
      setActiveNodes(prev => prev.map(node => 
        node.ip === nodeIp 
          ? { ...node, executed: true }
          : node
      ));

      toast.success(`Command executed on ${nodeIp}`);
      return result;
    } catch (error) {
      console.error('Node command execution failed', error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      {/* Header */}
      <header className="text-center space-y-4 py-8">
        <div className="flex items-center justify-center gap-3">
          <Activity className="h-12 w-12 text-primary animate-pulse" />
          <h1 className="text-5xl font-bold neon-text tracking-wider">
            Network Control Panel
          </h1>
        </div>
        <p className="text-muted-foreground font-mono">Real-time network monitoring and control system</p>
      </header>

      {/* Scan & Terminal Controls */}
      <div className="flex flex-col items-center gap-4">
        <ScanButton onScan={handleScan} isScanning={isScanning} />
        <Button
          onClick={() => setShowTerminal(true)}
          disabled={!scanCompleted}
          variant="secondary"
          className="neon-border"
        >
          {scanCompleted ? 'Open Terminal' : 'Scan to Enable Terminal'}
        </Button>
      </div>

      {/* Command Terminal Section - placed above nodes */}
      {showTerminal && (
        <div className="max-w-4xl mx-auto">
          <CommandTerminal onCommand={handleCommand} />
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Nodes Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-success animate-pulse" />
            <h2 className="text-2xl font-bold font-mono text-primary">Active Nodes</h2>
            <span className="text-sm text-muted-foreground">({activeNodes.length})</span>
          </div>
          <div className="grid gap-4">
            {activeNodes.length === 0 ? (
              <div className="neon-border bg-card/30 p-8 rounded-lg text-center">
                <p className="text-muted-foreground font-mono">No active nodes detected. Click scan to begin.</p>
              </div>
            ) : (
              activeNodes.map((node) => (
                <NodeCard 
                  key={node.id} 
                  node={node} 
                  isExecutingCommand={isExecutingCommand}
                  onTerminalClick={handleNodeTerminalClick}
                />
              ))
            )}
          </div>
        </div>

        {/* Device List Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-accent animate-pulse" />
            <h2 className="text-2xl font-bold font-mono text-accent neon-text-purple">Device Registry</h2>
            <span className="text-sm text-muted-foreground">({devices.length})</span>
          </div>
          <DeviceGrid devices={devices} />
        </div>
      </div>

      {/* Node Terminal Modal */}
      {selectedNode && (
        <NodeTerminal
          node={selectedNode}
          isOpen={showNodeTerminal}
          onClose={() => {
            setShowNodeTerminal(false);
            setSelectedNode(null);
          }}
          onExecuteCommand={handleNodeCommand}
        />
      )}
    </div>
  );
};

export default Index;
