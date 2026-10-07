import { AlertCircle, AlertTriangle, Info, Terminal, Bug } from 'lucide-react';

export const getLogIcon = (level: string) => {
  switch (level) {
    case 'error':
      return <AlertCircle className="cdw-icon-error size-3.5" />;
    case 'warn':
      return <AlertTriangle className="cdw-icon-warn size-3.5" />;
    case 'info':
      return <Info className="cdw-icon-info size-3.5" />;
    case 'debug':
      return <Terminal className="cdw-icon-debug size-3.5" />;
    default:
      return <Bug className="cdw-icon-log size-3.5" />;
  }
};
