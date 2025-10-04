import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Terminal, X, Play } from "lucide-react";

interface NodeTerminalProps {
  node: {
    id: string;
    ip: string;
    hostname: string;
    status: string;
    timestamp: string;
    executed?: boolean;
  };
  isOpen: boolean;
  onClose: () => void;
  onExecuteCommand: (command: string, nodeIp: string) => Promise<BackendResponse>;
}

interface CommandResult {
  command: string;
  output: string;
  error: string;
  status: string;
  timestamp: string;
}

interface BackendResponse {
  command: string;
  results: {
    [host: string]: {
      status: string;
      output: string;
      error: string;
    };
  };
}

export const NodeTerminal = ({ node, isOpen, onClose, onExecuteCommand }: NodeTerminalProps) => {
  const [commandHistory, setCommandHistory] = useState<CommandResult[]>([]);
  const [currentCommand, setCurrentCommand] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [commandHistory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCommand.trim() || isExecuting) return;

    const command = currentCommand.trim();
    setIsExecuting(true);

    // Add command to history immediately
    const newResult: CommandResult = {
      command,
      output: '',
      error: '',
      status: 'Executing...',
      timestamp: new Date().toISOString(),
    };

    setCommandHistory(prev => [...prev, newResult]);
    setCurrentCommand('');

    try {
      const response = await onExecuteCommand(command, node.ip);
      
      // Extract the result for this specific node
      const nodeResult = response.results[node.ip];
      
      if (nodeResult) {
        // Update the last command result with actual output
        setCommandHistory(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            status: nodeResult.status,
            output: nodeResult.output || '',
            error: nodeResult.error || '',
          };
          return updated;
        });
      } else {
        // Fallback if no specific result found
        setCommandHistory(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            status: 'Error',
            error: 'No response received from node',
          };
          return updated;
        });
      }
    } catch (error) {
      // Update the last command result with error status
      setCommandHistory(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          status: 'Error',
          error: error instanceof Error ? error.message : 'Unknown error',
        };
        return updated;
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Success':
        return 'text-success';
      case 'Error':
        return 'text-destructive';
      case 'Executing...':
        return 'text-yellow-400';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] bg-background/95 backdrop-blur-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono">
            <Terminal className="h-5 w-5 text-primary" />
            Terminal - {node.hostname} ({node.ip})
          </DialogTitle>
        </DialogHeader>
        
        <Card className="neon-border-green bg-terminal-bg/50 backdrop-blur-sm p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-terminal-border pb-2">
            <Terminal className="h-5 w-5 text-terminal-text" />
            <h3 className="font-mono text-terminal-text neon-text-green font-bold">
              Node Terminal
            </h3>
            <div className="ml-auto flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs text-success font-mono">Connected</span>
            </div>
          </div>

          <ScrollArea className="h-96 pr-4" ref={scrollRef}>
            <div className="space-y-3 font-mono text-sm">
              {commandHistory.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <Terminal className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No commands executed yet</p>
                  <p className="text-xs">Enter a command below to get started</p>
                </div>
              ) : (
                commandHistory.map((entry, index) => (
                  <div key={index} className="space-y-1">
                    <div className="text-terminal-text">
                      <span className="text-success">{'>'}</span> {entry.command}
                    </div>
                    {entry.output ? (
                      <div className="text-muted-foreground pl-4 whitespace-pre-wrap bg-muted/20 rounded p-2 font-mono text-xs">
                        {entry.output}
                      </div>
                    ) : entry.status === 'Success' && !entry.error ? (
                      <div className="text-success pl-4 bg-success/10 rounded p-2 font-mono text-xs">
                        Command executed successfully (no output)
                      </div>
                    ) : null}
                    {entry.error && (
                      <div className="text-destructive pl-4 whitespace-pre-wrap bg-destructive/10 rounded p-2 font-mono text-xs">
                        Error: {entry.error}
                      </div>
                    )}
                    <div className={`text-xs pl-4 ${getStatusColor(entry.status)}`}>
                      [{entry.status}] - {new Date(entry.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <span className="text-success font-mono text-lg">{'>'}</span>
            <Input
              value={currentCommand}
              onChange={(e) => setCurrentCommand(e.target.value)}
              placeholder="Enter command..."
              disabled={isExecuting}
              className="flex-1 bg-terminal-bg border-terminal-border text-terminal-text font-mono focus:border-success focus:ring-success placeholder:text-muted-foreground/50"
            />
            <Button
              type="submit"
              disabled={!currentCommand.trim() || isExecuting}
              size="sm"
              className="bg-success/20 hover:bg-success/30 text-success border-success/50"
            >
              {isExecuting ? (
                <div className="h-4 w-4 border-2 border-success border-t-transparent rounded-full animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
          </form>
        </Card>
      </DialogContent>
    </Dialog>
  );
};
