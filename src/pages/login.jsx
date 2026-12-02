import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

import { useAuthLogin } from "@/api/auth";

export default function LoginForm() {
  const userLogin = useAuthLogin();
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userLogin.isPending) return;
    userLogin.mutate({
      email: form.email,
      password: form.password,
    });
  };
  return (
    <main className="flex min-h-svh w-full items-center justify-center bg-muted/40 px-4 py-8 selection:bg-primary selection:text-primary-foreground">
      <Card className="w-full max-w-md gap-7 py-7 sm:py-9">
        <CardHeader className="gap-3 px-6 text-center sm:px-9">
          <CardTitle>
            <h1 className="text-2xl font-semibold tracking-tight">Login</h1>
          </CardTitle>
          <CardDescription className="mx-auto max-w-xs text-pretty leading-relaxed">
            Enter your username or email to access your account
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 sm:px-9">
          <form onSubmit={handleSubmit} className="space-y-5" aria-busy={userLogin.isPending}>
            <div className="space-y-2">
              <Label htmlFor="email">Username / Email</Label>
              <Input
                value={form.email}
                onChange={handleChange}
                id="email"
                name="email"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                readOnly={userLogin.isPending}
                className="px-3 caret-primary"
                placeholder="Enter your username or email"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
              <Input
                value={form.password}
                onChange={handleChange}
                name="password"
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                readOnly={userLogin.isPending}
                className="pl-3 pr-12 caret-primary"
                placeholder="Enter your password"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute inset-y-1 right-1 h-auto w-10 text-muted-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="password"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
              </div>
            </div>
            {userLogin.isError && (
              <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-3 text-sm leading-relaxed text-destructive">
                {userLogin.error?.message || "Unable to log in. Please try again."}
              </div>
            )}
            <Button
              type="submit"
              disabled={userLogin.isPending}
              className="h-12 w-full hover:bg-primary/90 disabled:opacity-60"
              size="lg"
            >
              {userLogin.isPending && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}
              <span role="status">{userLogin.isPending ? "Logging in..." : "Login"}</span>
            </Button>
            <div className="flex justify-center border-t border-border pt-4">
              <Link
                to="/forgot-password"
                className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                Forgot your password?
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
