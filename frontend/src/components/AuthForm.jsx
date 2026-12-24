import { useState } from "react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

const fields = [
  ["fullName", "Full name", UserRound, "name", "text"],
  ["email", "Email address", Mail, "email", "email"],
  ["password", "Password", LockKeyhole, "current-password", "password"],
];

function validate(input, signup) {
  if (!input.value || (input.name === "fullName" && !input.value.trim()))
    return "Enter your " + (input.name === "fullName" ? "full name" : input.name) + ".";
  if (
    input.name === "email" &&
    (input.validity.typeMismatch || (signup && !/\S+@\S+\.\S+/.test(input.value)))
  )
    return "Enter a valid email address.";
  if (signup && input.name === "password" && input.value.length < 6) return "Use at least 6 characters.";
}

function Strength({ password }) {
  const score =
    password.length < 6
      ? 0
      : password.length < 10
        ? 1
        : password.length >= 14 && /[^a-z]/i.test(password)
          ? 3
          : 2;
  return (
    <div className="strength" role="status">
      {[0, 1, 2, 3].map((n) => (
        <i key={n} data-filled={n <= score} />
      ))}
      {["Too short", "Weak", "Fair", "Strong"][score]}
    </div>
  );
}

export default function AuthForm({ signup = false }) {
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [password, setPassword] = useState("");
  const {
    login,
    signup: register,
    isLoggingIn,
    isSigningUp,
    isGoogleLoading,
    authUser,
  } = useAuthStore();
  const busy = isLoggingIn || isSigningUp || isGoogleLoading;
  const inputs = signup ? fields : fields.slice(1);

  function submit(event) {
    event.preventDefault();
    if (busy || authUser) return;
    const form = event.currentTarget;
    const issues = {};
    for (const [name] of inputs) {
      const error = validate(form.elements[name], signup);
      if (error) issues[name] = error;
    }
    setErrors(issues);
    const first = Object.keys(issues)[0];
    if (first) return form.elements[first].focus();
    const data = Object.fromEntries(new FormData(form));
    if (signup) register(data);
    else login(data);
  }

  return (
    <form noValidate onSubmit={submit}>
      {inputs.map(([name, title, Icon, complete, type]) => {
        const secret = name === "password";
        const id = "access-" + name;
        return (
          <div key={name}>
            <div className="field">
              <Icon size={20} aria-hidden="true" />
              <input
                id={id}
                name={name}
                required
                placeholder=" "
                autoComplete={secret && signup ? "new-password" : complete}
                type={secret && visible ? "text" : type}
                aria-invalid={!!errors[name]}
                aria-describedby={errors[name] ? id + "-error" : undefined}
                onBlur={(e) => setErrors({ ...errors, [name]: validate(e.target, signup) })}
                onChange={(e) => {
                  if (secret && signup) setPassword(e.target.value);
                  if (errors[name]) setErrors({ ...errors, [name]: validate(e.target, signup) });
                }}
              />
              <label htmlFor={id}>{title}</label>
              {secret && (
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              )}
            </div>
            {errors[name] && (
              <p role="alert" id={id + "-error"}>
                {errors[name]}
              </p>
            )}
            {secret && signup && password && <Strength password={password} />}
          </div>
        );
      })}
      <button className="submit-access" disabled={busy || !!authUser} aria-live="polite">
        <span>
          {authUser ? (
            <>
              <Check /> <span className="sr-only">Signed in</span>
            </>
          ) : busy ? (
            <>
              <LoaderCircle className="loader" /> <span className="sr-only">Please wait</span>
            </>
          ) : (
            <>
              {signup ? "Create account" : "Sign in"} <ArrowRight size={20} />
            </>
          )}
        </span>
      </button>
    </form>
  );
}
