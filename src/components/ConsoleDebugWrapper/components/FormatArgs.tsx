import { memo, type ReactNode } from 'react';
import { highlight, languages } from 'prismjs';
import 'prismjs/components/prism-json';

const FormatArgs = ({ args }: { args: any[] }) => {
  const formatSingleArg = (arg: any): ReactNode => {
    if (arg === null) {
      return <span className="cdw-syn-keyword">null</span>;
    }

    if (arg === undefined) {
      return <span className="cdw-syn-keyword">undefined</span>;
    }

    if (typeof arg === 'string') {
      return <span className="cdw-syn-string">"{arg}"</span>;
    }

    if (typeof arg === 'number') {
      return <span className="cdw-syn-number">{arg}</span>;
    }

    if (typeof arg === 'boolean') {
      return <span className="cdw-syn-keyword">{arg.toString()}</span>;
    }

    if (Array.isArray(arg)) {
      return (
        <div className="ml-4">
          [
          {arg.map((item, i) => (
            <div key={i} className="ml-4">
              {formatSingleArg(item)}
              {i < arg.length - 1 ? ',' : ''}
            </div>
          ))}
          ]
        </div>
      );
    }

    if (typeof arg === 'object') {
      try {
        const jsonString = JSON.stringify(arg, null, 2);
        const html = highlight(jsonString, languages.json, 'json');
        return <pre className="cdw-json overflow-x-auto rounded-md border border-border p-2.5 text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />;
      } catch (e) {
        console.log(e);
        return <span className="cdw-syn-error">[Non-serializable object]</span>;
      }
    }

    return <span>{String(arg)}</span>;
  };

  return (
    <div className="space-y-1 w-full ">
      {args.map((arg, i) => (
        <div key={i} className="font-mono text-sm">
          {formatSingleArg(arg)}
        </div>
      ))}
    </div>
  );
};

export default memo(FormatArgs);
