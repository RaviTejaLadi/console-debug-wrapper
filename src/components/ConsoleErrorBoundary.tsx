import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "kalki-ui/card";
import { Alert, AlertBody, AlertHeader } from "kalki-ui/alert";
import { Button, ButtonIcon, ButtonText } from "kalki-ui/button";
import { Box } from "kalki-ui/box";
import { Group } from "kalki-ui/group";
import { ThemeIcon } from "kalki-ui/theme-icon";
import type { ConsoleErrorBoundaryProps } from "../types";
import { consoleInterceptor } from "../utils/consoleInterceptor";
import { consoleThemeClass } from "../utils/theme";

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Production React Error Boundary that logs caught render errors straight into
 * `@kalki/console-debug-wrapper` and renders a Kalki UI recovery card.
 */
class ConsoleErrorBoundary extends React.Component<
  ConsoleErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const boundaryName = this.props.boundaryName ?? "ErrorBoundary";
    const componentStack = info.componentStack ?? "";
    consoleInterceptor.emitCustom("error", [error], {
      method: "ErrorBoundary",
      tag: boundaryName,
      stack: [error.stack, componentStack].filter(Boolean).join("\n"),
    });
    this.props.onError?.(error, componentStack);
  }

  resetError = (): void => {
    this.setState({ error: null });
  };

  render(): React.ReactNode {
    const { error } = this.state;
    const { children, fallback, theme = "light", boundaryName = "ErrorBoundary" } =
      this.props;

    if (!error) return children;

    if (typeof fallback === "function") {
      return fallback({ error, resetError: this.resetError });
    }
    if (fallback !== undefined) {
      return fallback;
    }

    return (
      <Box className={consoleThemeClass(theme)} style={{ padding: "1rem" }}>
        <Card>
          <CardHeader>
            <Group gap="sm" align="center">
              <ThemeIcon variant="light" color="danger" size="md" radius="md">
                <AlertTriangle aria-hidden="true" />
              </ThemeIcon>
              <Box>
                <CardTitle>Something went wrong</CardTitle>
                <CardDescription>
                  Caught by {boundaryName}. Full details were logged to the console.
                </CardDescription>
              </Box>
            </Group>
          </CardHeader>
          <CardContent>
            <Alert variant="danger">
              <AlertHeader>{error.name || "Error"}</AlertHeader>
              <AlertBody>{error.message || "Unexpected render error."}</AlertBody>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button variant="primary" size="sm" onClick={this.resetError}>
              <ButtonIcon>
                <RotateCcw size={14} aria-hidden="true" />
              </ButtonIcon>
              <ButtonText>Try again</ButtonText>
            </Button>
          </CardFooter>
        </Card>
      </Box>
    );
  }
}

export default ConsoleErrorBoundary;
