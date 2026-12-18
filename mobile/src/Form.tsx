import { DateField } from "./DateField";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as Picker from "expo-image-picker";
import { visibleFields, initial, payload } from "../../shared/form";
import type { Kind, Values, Row } from "../../shared/api";
import { s, Button, muted } from "./ui";

type Props = {
  kind: Kind;
  row?: Row;
  habits?: Row[];
  parent?: Row;
  date?: string;
  save: (v: Values) => Promise<void>;
  cancel: () => void;
};
const hints: Values = {
  number: "0,00",
};
export function Form({ kind, row, habits, parent, date, save, cancel }: Props) {
  const [v, set] = useState(() => initial(kind, row, date));
  const mode =
    (kind === "registros" ? parent?.tipoRegistro : v.tipoRegistro) ??
    "continuo";
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const change = (key: string, value: string) =>
    set((prev) => ({ ...prev, [key]: value }));
  async function run(action: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await action();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function choose() {
    const result = await Picker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      base64: true,
      quality: 0.68,
    });
    if (result.canceled) return;
    const data = result.assets[0].base64;
    if (!data || data.length > 2796204)
      throw Error("Use uma imagem menor, de até 2 MB.");
    const type = data.startsWith("iVBOR")
      ? "png"
      : data.startsWith("UklG")
        ? "webp"
        : "jpeg";
    change("imagem", "data:image/" + type + ";base64," + data);
  }
  const login = kind === "login",
    auth = login || kind === "cadastro";
  return (
    <KeyboardAvoidingView
      style={s.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.pad}
        keyboardShouldPersistTaps="handled"
      >
        {auth && (
          <View style={s.hero}>
            <View style={s.sun} />
            <Text style={s.bold}>✳ NOTAS &amp; JOURNAL</Text>
            <Text
              style={[
                s.heading,
                {
                  fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
                  fontSize: 35,
                  marginVertical: 18,
                },
              ]}
            >
              Seu dia,{"\n"}no seu ritmo.
            </Text>
          </View>
        )}
        <View style={s.card}>
          {auth && (
            <Text style={s.heading}>{login ? "Entrar" : "Crie sua conta"}</Text>
          )}
          {visibleFields(kind, habits, mode).map((f) => (
            <View key={f.key} style={{ gap: 7 }}>
              <Text style={s.bold}>
                {f.label}
                {f.required ? " *" : ""}
              </Text>
              {["date", "time", "datetime-local"].includes(f.type) ? (
                <DateField
                  type={f.type}
                  label={f.label}
                  value={v[f.key]}
                  required={f.required}
                  change={(val) => change(f.key, val)}
                  defaultDay={date}
                />
              ) : f.options ? (
                <View style={s.wrap}>
                  {f.options.map(([value, text]) => (
                    <Button
                      key={value}
                      text={text}
                      solid={v[f.key] === value}
                      action={() => change(f.key, value)}
                    />
                  ))}
                </View>
              ) : f.type === "image" ? (
                <>
                  {!!v.imagem && (
                    <Image
                      resizeMode="contain"
                      style={s.photo}
                      source={{ uri: v.imagem }}
                    />
                  )}
                  <Button text="Escolher foto" action={() => run(choose)} />
                  {!!v.imagem && (
                    <Button
                      text="Remover imagem"
                      action={() => change("imagem", "")}
                    />
                  )}
                </>
              ) : (
                <TextInput
                  accessibilityLabel={f.label}
                  value={v[f.key]}
                  onChangeText={(t) => change(f.key, t)}
                  placeholder={
                    f.type === "number" && mode === "discreto"
                      ? "1"
                      : hints[f.type]
                  }
                  placeholderTextColor={muted}
                  multiline={f.type === "area"}
                  secureTextEntry={f.type === "password"}
                  autoCapitalize={
                    ["email", "password"].includes(f.type)
                      ? "none"
                      : "sentences"
                  }
                  autoCorrect={["text", "area"].includes(f.type)}
                  keyboardType={
                    f.type === "email"
                      ? "email-address"
                      : f.type === "number"
                        ? mode === "discreto"
                          ? "number-pad"
                          : "decimal-pad"
                        : "default"
                  }
                  style={[
                    s.input,
                    f.type === "area" && {
                      minHeight: 110,
                      textAlignVertical: "top",
                    },
                  ]}
                />
              )}
            </View>
          ))}
          {!!error && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          <Button
            solid
            disabled={busy}
            text={
              busy
                ? "Aguarde…"
                : login
                  ? "Entrar"
                  : auth
                    ? "Criar conta"
                    : "Salvar"
            }
            action={() =>
              run(async () => {
                payload(kind, v, row, parent);
                await save(v);
              })
            }
          />
          <Button
            disabled={busy}
            text={login ? "Criar conta" : auth ? "Já tenho conta" : "Cancelar"}
            action={cancel}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
