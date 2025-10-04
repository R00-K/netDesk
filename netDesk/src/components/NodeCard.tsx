import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NodeCardProps {
  node: {
    id: string;
    ip: string;
    hostname: string;
    status: string;
    timestamp: string;
    executed?: boolean;
  };
  isExecutingCommand?: boolean;
  onTerminalClick?: (node: NodeCardProps['node']) => void;
}

export const NodeCard = ({ node, isExecutingCommand, onTerminalClick }: NodeCardProps) => {
  return (
    <Card className="relative overflow-hidden neon-border bg-card/50 backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_hsl(var(--primary)/0.3)] p-4 animate-fade-in">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-mono text-lg font-bold text-primary neon-text">{node.hostname}</h3>
          <p className={`text-sm font-mono ${isExecutingCommand ? 'text-yellow-400 drop-shadow-[0_0_6px_rgba(250,204,21,0.8)]' : 'text-muted-foreground'}`}>{node.ip}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onTerminalClick?.(node)}
            className="h-8 w-8 p-0 hover:bg-primary/20 hover:text-primary transition-all duration-200"
            title="Open Terminal"
          >
            <Terminal className="h-4 w-4" />
          </Button>
          <Badge className="bg-success/20 text-success neon-border-green border-success/50 hover:bg-success/30">
            <span className="relative flex h-2 w-2 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            Online
          </Badge>
        </div>
      </div>
      <div className="bg-muted/30 rounded-md p-3 font-mono text-xs overflow-x-auto">
        <pre className="text-muted-foreground">
{`{
  "id": "${node.id}",
  "ip": "${node.ip}",
  "hostname": "${node.hostname}",
  "status": "${node.status}",
  "timestamp": "${node.timestamp}",
  "executed": ${node.executed ? 'true' : 'false'}
}`}
        </pre>
      </div>
    </Card>
  );
};
