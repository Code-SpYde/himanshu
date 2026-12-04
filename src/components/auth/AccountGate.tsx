import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Sprout } from "lucide-react";
import { supabase } from "@/integrations/client";
import { DISTRICT_SUGGESTIONS, INDIAN_STATES_AND_UTS } from "@/lib/locations";
import { normalizeIndianMobile } from "@/lib/crops";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AccountGateProps = {
  onDemo: () => void;
  onSignedIn: () => void;
};

type AccountForm = {
  fullName: string;
  mobileNumber: string;
  password: string;
  state: string;
  district: string;
  blockOrTehsil: string;
  village: string;
  primaryMandi: string;
  landSizeAcres: string;
};

const EMPTY_ACCOUNT: AccountForm = {
  fullName: "",
  mobileNumber: "",
  password: "",
  state: "Madhya Pradesh",
  district: "",
  blockOrTehsil: "",
  village: "",
  primaryMandi: "",
  landSizeAcres: "",
};

export function AccountGate({ onDemo, onSignedIn }: AccountGateProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [form, setForm] = useState<AccountForm>(EMPTY_ACCOUNT);
  const [pendingPhone, setPendingPhone] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  function updateForm<K extends keyof AccountForm>(key: K, value: AccountForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeMode(nextMode: "signin" | "signup") {
    setMode(nextMode);
    setErrorMessage("");
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    setNotice("");

    const phone = normalizeIndianMobile(form.mobileNumber);
    if (!/^\+\d{10,15}$/.test(phone)) {
      setErrorMessage("Enter a valid mobile number with country code.");
      setBusy(false);
      return;
    }

    try {
      if (mode === "signup") {
        if (!form.fullName.trim() || !form.state || !form.district.trim()) {
          setErrorMessage("Add your name, state, and district to continue.");
          setBusy(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          phone,
          password: form.password,
          options: {
            data: {
              full_name: form.fullName.trim(),
              mobile_number: phone,
              state: form.state,
              district: form.district.trim(),
              block_or_tehsil: form.blockOrTehsil.trim(),
              village: form.village.trim(),
              primary_mandi: form.primaryMandi.trim(),
              land_size_acres: Number(form.landSizeAcres) || 0,
            },
          },
        });

        if (error) throw error;
        if (data.session) {
          onSignedIn();
          return;
        }

        setPendingPhone(phone);
        setNotice("A verification code has been sent to your mobile number.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ phone, password: form.password });
        if (error) throw error;
        onSignedIn();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to continue right now.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingPhone || !verificationCode.trim()) {
      setErrorMessage("Enter the verification code sent to your phone.");
      return;
    }

    setBusy(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: pendingPhone,
        token: verificationCode.trim(),
        type: "sms",
      });
      if (error) throw error;
      onSignedIn();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "That code could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  const districtSuggestions = DISTRICT_SUGGESTIONS[form.state] ?? [];

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-10 md:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)] md:items-center md:px-8 md:py-16">
      <section className="max-w-xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-sm font-medium text-muted-foreground">
          <Sprout className="size-4 text-success" aria-hidden="true" />
          Farmer services · मध्य प्रदेश and across India
        </div>
        <h1 className="max-w-xl text-4xl font-semibold leading-tight text-primary sm:text-5xl">
          Kisan Portal
          <span className="mt-2 block text-2xl font-medium text-foreground sm:text-3xl">
            किसान सुविधा पोर्टल
          </span>
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-8 text-muted-foreground">
          Keep your crop batches, harvest details, and farm records together in one trusted place.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" /> Private farmer records
          </span>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" /> Hindi and English field names
          </span>
        </div>
      </section>

      <section className="w-full max-w-xl justify-self-end border border-border bg-card p-5 shadow-sm sm:p-7">
        {pendingPhone ? (
          <form onSubmit={handleVerify} className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-saffron">Mobile verification</p>
              <h2 className="mt-2 text-2xl font-semibold text-foreground">Confirm your number</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{notice} · {pendingPhone}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="verification-code">Verification code</Label>
              <Input
                id="verification-code"
                autoComplete="one-time-code"
                inputMode="numeric"
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value)}
                required
              />
            </div>
            {errorMessage ? <p role="alert" className="text-sm font-medium text-destructive">{errorMessage}</p> : null}
            <Button className="w-full" type="submit" disabled={busy}>
              {busy ? "Verifying…" : "Verify and continue"}
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button className="w-full" type="button" variant="ghost" onClick={() => setPendingPhone("")}>
              Back to account details
            </Button>
          </form>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-saffron">Farmer account</p>
                <h2 className="mt-2 text-2xl font-semibold text-foreground">
                  {mode === "signin" ? "Sign in to your records" : "Create farmer profile"}
                </h2>
              </div>
              <div className="flex shrink-0 rounded-sm border border-border p-1" role="group" aria-label="Account action">
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "signin" ? "default" : "ghost"}
                  onClick={() => changeMode("signin")}
                >
                  Sign in
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "signup" ? "default" : "ghost"}
                  onClick={() => changeMode("signup")}
                >
                  Register
                </Button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "signup" ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="farmer-name">Full name</Label>
                    <Input
                      id="farmer-name"
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(event) => updateForm("fullName", event.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="farmer-state">State</Label>
                      <Select value={form.state} onValueChange={(value) => updateForm("state", value)}>
                        <SelectTrigger id="farmer-state" aria-label="State">
                          <SelectValue placeholder="Choose state" />
                        </SelectTrigger>
                        <SelectContent>
                          {INDIAN_STATES_AND_UTS.map((state) => (
                            <SelectItem key={state} value={state}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="farmer-district">District</Label>
                      <Input
                        id="farmer-district"
                        list="farmer-district-options"
                        autoComplete="address-level2"
                        value={form.district}
                        onChange={(event) => updateForm("district", event.target.value)}
                        required
                      />
                      <datalist id="farmer-district-options">
                        {districtSuggestions.map((district) => <option key={district} value={district} />)}
                      </datalist>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="farmer-block">Block / Tehsil</Label>
                      <Input id="farmer-block" value={form.blockOrTehsil} onChange={(event) => updateForm("blockOrTehsil", event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="farmer-village">Village</Label>
                      <Input id="farmer-village" autoComplete="address-level3" value={form.village} onChange={(event) => updateForm("village", event.target.value)} />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="primary-mandi">Primary mandi</Label>
                      <Input id="primary-mandi" value={form.primaryMandi} onChange={(event) => updateForm("primaryMandi", event.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="land-size">Landholding (acres)</Label>
                      <Input id="land-size" type="number" min="0" step="0.01" value={form.landSizeAcres} onChange={(event) => updateForm("landSizeAcres", event.target.value)} />
                    </div>
                  </div>
                </>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="farmer-mobile">Mobile number</Label>
                <Input
                  id="farmer-mobile"
                  type="tel"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  value={form.mobileNumber}
                  onChange={(event) => updateForm("mobileNumber", event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="farmer-password">Password</Label>
                <Input
                  id="farmer-password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  minLength={8}
                  value={form.password}
                  onChange={(event) => updateForm("password", event.target.value)}
                  required
                />
              </div>

              {notice && !pendingPhone ? <p role="status" className="text-sm text-success">{notice}</p> : null}
              {errorMessage ? <p role="alert" className="text-sm font-medium text-destructive">{errorMessage}</p> : null}
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? "Please wait…" : mode === "signin" ? "Continue to my crops" : "Create farmer account"}
                <ArrowRight aria-hidden="true" />
              </Button>
            </form>
          </>
        )}

        <div className="mt-6 border-t border-border pt-5">
          <Button type="button" variant="outline" className="w-full" onClick={onDemo}>
            Open sample inventory
          </Button>
        </div>
      </section>
    </main>
  );
}
