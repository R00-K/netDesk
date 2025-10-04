import { Button } from "@/components/ui/button";
import { Scan } from "lucide-react";

interface ScanButtonProps {
  onScan: () => void;
  isScanning: boolean;
}

export const ScanButton = ({ onScan, isScanning }: ScanButtonProps) => {
  return (
    <Button
      onClick={onScan}
      disabled={isScanning}
      size="lg"
      className="relative overflow-hidden bg-primary/10 border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300 neon-border pulse-glow px-8 py-6 text-lg font-bold"
    >
      <Scan className={`mr-2 h-6 w-6 ${isScanning ? 'animate-spin' : ''}`} />
      {isScanning ? 'Scanning...' : 'Scan Network'}
      {isScanning && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/30 to-transparent scan-animation" />
      )}
    </Button>
  );
};
