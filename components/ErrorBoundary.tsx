import { Component, ReactNode } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { logger } from "../lib/logger";

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    logger.error("ErrorBoundary", "Uncaught render error", error, { componentStack: info.componentStack });
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: "#0D3A35", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <Text style={{ color: "#E9EBE4", fontSize: 18, fontWeight: "700", marginBottom: 8, textAlign: "center" }}>
            Что-то пошло не так
          </Text>
          <Text style={{ color: "#B1B7AB", fontSize: 14, marginBottom: 24, textAlign: "center" }}>
            Приложение столкнулось с ошибкой. Попробуй перезапустить.
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ error: null })}
            style={{ backgroundColor: "#C7A86C", borderRadius: 12, paddingVertical: 12, paddingHorizontal: 28 }}
          >
            <Text style={{ color: "#0D3A35", fontWeight: "700" }}>Попробовать снова</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}
