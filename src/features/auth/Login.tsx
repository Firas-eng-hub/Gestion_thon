import { useState } from "react";
import { Forgot } from "./Forgot";
import { SignIn } from "./SignIn";

export function Login() {
  const [mode, setMode] = useState<"login" | "forgot">("login");
  return mode === "login" ? <SignIn onForgot={() => setMode("forgot")} /> : <Forgot onBack={() => setMode("login")} />;
}
