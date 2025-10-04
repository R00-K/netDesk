import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Device {
  id: string;
  name: string;
  ip: string;
  mac: string;
  status: 'online' | 'offline';
  type: string;
}

interface DeviceGridProps {
  devices: Device[];
}

export const DeviceGrid = ({ devices }: DeviceGridProps) => {
  return (
    <div className="space-y-2">
      {devices.map((device) => (
        <Card
          key={device.id}
          className={`neon-border p-4 transition-all duration-300 hover:scale-[1.02] ${
            device.status === 'online'
              ? 'bg-card/70 hover:shadow-[0_0_20px_hsl(var(--success)/0.2)]'
              : 'bg-card/30 opacity-60'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h4 className={`font-mono font-bold ${device.status === 'online' ? 'text-primary neon-text' : 'text-muted-foreground'}`}>
                  {device.name}
                </h4>
                <Badge 
                  className={device.status === 'online' 
                    ? 'bg-success/20 text-success border-success/50' 
                    : 'bg-destructive/20 text-destructive border-destructive/50'
                  }
                >
                  {device.status === 'online' && (
                    <span className="relative flex h-2 w-2 mr-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                    </span>
                  )}
                  {device.status}
                </Badge>
              </div>
              <div className="bg-muted/20 rounded p-2 font-mono text-xs">
                <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                  <span>IP: <span className="text-foreground">{device.ip}</span></span>
                  <span>MAC: <span className="text-foreground">{device.mac}</span></span>
                  <span>Type: <span className="text-foreground">{device.type}</span></span>
                  <span>ID: <span className="text-foreground">{device.id}</span></span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
