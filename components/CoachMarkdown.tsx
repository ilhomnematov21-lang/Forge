import { Text, View } from "react-native";

interface Props {
  text:  string;
  color: string;
}

// Лёгкий рендерер markdown под словарь ответов AI-тренера: **bold**, *italic*,
// заголовки # / ##, списки -/*/1. Без внешней зависимости — сторонние RN
// markdown-библиотеки не проверены на совместимость с RN 0.85/Expo 56.
function renderInline(line: string, baseStyle: { color: string; fontSize: number; lineHeight: number }, key: number) {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return (
    <Text key={key} style={baseStyle}>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <Text key={i} style={{ fontWeight: "800" }}>{part.slice(2, -2)}</Text>;
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return <Text key={i} style={{ fontStyle: "italic" }}>{part.slice(1, -1)}</Text>;
        }
        return part;
      })}
    </Text>
  );
}

export default function CoachMarkdown({ text, color }: Props) {
  const lines = text.split("\n");
  const baseStyle = { color, fontSize: 15, lineHeight: 22 };

  return (
    <View>
      {lines.map((line, i) => {
        if (!line.trim()) return <View key={i} style={{ height: 8 }} />;

        const headerMatch = line.match(/^(#{1,2})\s+(.*)$/);
        if (headerMatch) {
          return (
            <Text key={i} style={{ color, fontSize: headerMatch[1].length === 1 ? 18 : 16, fontWeight: "800", marginBottom: 4 }}>
              {headerMatch[2]}
            </Text>
          );
        }

        const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);
        const numberedMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (bulletMatch || numberedMatch) {
          const bullet = bulletMatch ? "•" : `${numberedMatch![1]}.`;
          const content = bulletMatch ? bulletMatch[1] : numberedMatch![2];
          return (
            <View key={i} style={{ flexDirection: "row", marginBottom: 2 }}>
              <Text style={{ ...baseStyle, width: 18 }}>{bullet}</Text>
              <View style={{ flex: 1 }}>
                {renderInline(content, { ...baseStyle }, i)}
              </View>
            </View>
          );
        }

        return renderInline(line, baseStyle, i);
      })}
    </View>
  );
}
