import { useEffect, useRef, useState, type ReactNode } from "react";
import { crypt } from "./io";
async function verify(pin: string) {
  try {
    await crypt(
      Uint8Array.from(atob(localStorage.lock), (x) => x.charCodeAt(0)),
      pin,
      true,
    );
    return true;
  } catch {
    return false;
  }
}
export function LockSettings() {
  const [pin, set] = useState(""),
    [repeat, confirmPin] = useState(""),
    [has, change] = useState(!!localStorage.lock);
  return (
    <details>
      <summary>Bloqueio local</summary>
      <p>
        Bloqueia a interface ao abrir ou sair do app. Não criptografa o banco.
        Guarde sua senha.
      </p>
      <label>
        Senha de acesso
        <input
          type="password"
          value={pin}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {!has && (
        <label>
          Repita a senha
          <input
            type="password"
            value={repeat}
            onChange={(e) => confirmPin(e.target.value)}
          />
        </label>
      )}
      <button
        onClick={async () => {
          if (has) {
            if (!(await verify(pin))) return alert("Senha incorreta");
            localStorage.removeItem("lock");
          } else {
            if (pin.length < 6) return alert("Use ao menos 6 caracteres");
            if (pin !== repeat) return alert("Senhas diferentes");
            localStorage.lock = btoa(
              String.fromCharCode(
                ...(await crypt(
                  crypto.getRandomValues(new Uint8Array(16)),
                  pin,
                )),
              ),
            );
          }
          set("");
          confirmPin("");
          change(!has);
        }}
      >
        {has ? "Desativar bloqueio" : "Ativar bloqueio"}
      </button>
    </details>
  );
}
export function Lock({ children }: { children: ReactNode }) {
  const [locked, lock] = useState(!!localStorage.lock),
    [opened, start] = useState(!locked),
    [pin, set] = useState("");
  const shield = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const check = () => {
      if (document.hidden && localStorage.lock) lock(true);
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  useEffect(() => {
    if (locked) shield.current?.showModal();
  }, [locked]);
  return (
    <>
      {opened && children}
      {locked && (
        <dialog
          ref={shield}
          className="shell shield"
          onCancel={(e) => e.preventDefault()}
        >
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await verify(pin)) {
                set("");
                start(true);
                lock(false);
              } else alert("Senha incorreta");
            }}
          >
            <h2>HomeOS</h2>
            <label>
              Senha local
              <input
                type="password"
                value={pin}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <button className="primary">Desbloquear</button>
          </form>
        </dialog>
      )}
    </>
  );
}
