import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "./text";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Erro capturado pelo ErrorBoundary:", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
          <View style={styles.card}>
            <View style={styles.iconRing}>
              <Ionicons name="alert-circle-outline" size={38} color="#FF6B00" />
            </View>
            <Text style={styles.title}>Algo deu errado</Text>
            <Text style={styles.subtitle}>
              Encontramos um erro inesperado nesta tela. Seus dados salvos continuam seguros.
            </Text>
            <TouchableOpacity style={styles.btn} onPress={this.handleReset} activeOpacity={0.85}>
              <Ionicons name="refresh" size={18} color="#FF6B00" />
              <Text style={styles.btnText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0D",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#111118",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.35)",
    padding: 26,
    alignItems: "center",
  },
  iconRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(255, 107, 0, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 22,
  },
  btn: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#FF6B00",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnText: {
    color: "#FF6B00",
    fontSize: 14,
    fontWeight: "900",
    textTransform: "uppercase",
  },
});
