import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Terminal } from "lucide-react";

interface CommandOutput {
  command: string;
  output: string;
  timestamp: string;
}

interface CommandTerminalProps {
  onCommand: (command: string) => void;
}

export const CommandTerminal = ({ onCommand }: CommandTerminalProps) => {
  const [commandHistory, setCommandHistory] = useState<CommandOutput[]>([
    {
      command: 'system init',
      output: 'Network Control System v3.0.1 initialized\nAll systems operational',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [currentCommand, setCurrentCommand] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [commandHistory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCommand.trim()) return;

    const newOutput: CommandOutput = {
      command: currentCommand,
      output: `Executing: ${currentCommand}\n> Command sent to backend endpoint\n> Awaiting response...`,
      timestamp: new Date().toISOString(),
    };

    setCommandHistory([...commandHistory, newOutput]);
    onCommand(currentCommand);
    setCurrentCommand('');
  };

  return (
    <Card className="neon-border-green bg-terminal-bg/50 backdrop-blur-sm p-4 space-y-4">
      <div className="flex items-center gap-2 border-b border-terminal-border pb-2">
        <Terminal className="h-5 w-5 text-terminal-text" />
        <h3 className="font-mono text-terminal-text neon-text-green font-bold">Command Terminal</h3>
      </div>

      <ScrollArea className="h-64 pr-4" ref={scrollRef}>
        <div className="space-y-3 font-mono text-sm">
          {commandHistory.map((entry, index) => (
            <div key={index} className="space-y-1">
              <div className="text-terminal-text">
                <span className="text-success">{'>'}</span> {entry.command}
              </div>
              <div className="text-muted-foreground pl-4 whitespace-pre-wrap">
                {entry.output}
              </div>
              <div className="text-xs text-muted-foreground/50 pl-4">
                [{new Date(entry.timestamp).toLocaleTimeString()}]
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <span className="text-success font-mono text-lg">{'>'}</span>
        <Input
          value={currentCommand}
          onChange={(e) => setCurrentCommand(e.target.value)}
          placeholder="Enter command..."
          className="flex-1 bg-terminal-bg border-terminal-border text-terminal-text font-mono focus:border-success focus:ring-success placeholder:text-muted-foreground/50"
        />
      </form>
    </Card>
  );
};
