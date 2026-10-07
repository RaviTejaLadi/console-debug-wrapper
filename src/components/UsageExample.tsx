import React from "react";

const buttonClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted";

const UsageExample: React.FC = () => {
  const handleLog = () => {
    console.log("This is a standard log message.", { user: "John Doe", id: 123 });
  };

  const handleWarn = () => {
    console.warn("This is a warning message. Something might be wrong.");
  };

  const handleError = () => {
    console.error("This is an error message. An operation failed.", new Error("Failed to fetch data"));
  };

  const handleInfo = () => {
    console.info("This is an info message with some useful information.");
  };

  const handleTable = () => {
    console.table([
      { fruit: "Apple", color: "Red" },
      { fruit: "Banana", color: "Yellow" },
      { fruit: "Grapes", color: "Purple" },
    ]);
  };

  const handleDebug = () => {
    console.debug("This is a debug message.", { a: 1, b: 2 });
  };

  const handleSampleSession = () => {
    const user = { name: "Ravi", age: 28, role: "Developer" };
    console.log("User Data:", user);
    console.info("Application started successfully");
    console.warn("Warning: API response time is slow");
    console.error("Error: Failed to load dashboard");
    console.group("User Details");
    console.log("Name:", user.name);
    console.log("Role:", user.role);
    console.groupEnd();
    console.count("Login attempts");
    console.count("Login attempts");
    console.time("Render pass");
    console.timeEnd("Render pass");
    console.debug("Debug Message: User object", user);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h3 className="text-base font-semibold tracking-tight">Generate logs</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        These buttons call the real <code className="font-mono text-foreground">console</code> API.
        Open the floating console with the button at the bottom right, or press{" "}
        <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">`</kbd>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={handleLog} className={buttonClass}>console.log</button>
        <button type="button" onClick={handleWarn} className={buttonClass}>console.warn</button>
        <button type="button" onClick={handleError} className={buttonClass}>console.error</button>
        <button type="button" onClick={handleInfo} className={buttonClass}>console.info</button>
        <button type="button" onClick={handleTable} className={buttonClass}>console.table</button>
        <button type="button" onClick={handleDebug} className={buttonClass}>console.debug</button>
        <button type="button" onClick={handleSampleSession} className={buttonClass}>
          Run a sample session
        </button>
      </div>
    </div>
  );
};

export default UsageExample;
