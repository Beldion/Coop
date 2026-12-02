import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Edit, Save, X } from "lucide-react";
import { useAuthProfile, useUpdateProfile } from "@/api/users";

const sections = [
  {
    title: "Personal information",
    fields: [
      { key: "first_name", label: "First Name", required: true, autoComplete: "given-name" },
      { key: "middle_name", label: "Middle Name", autoComplete: "additional-name" },
      { key: "last_name", label: "Last Name", required: true, autoComplete: "family-name" },
      { key: "employee_id", label: "Employee ID" },
      { key: "birthdate", label: "Birthdate", type: "date", autoComplete: "bday" },
      { key: "phone", label: "Phone", required: true, type: "tel", autoComplete: "tel" },
      { key: "tin", label: "TIN" },
    ],
  },
  {
    title: "Address",
    fields: [
      { key: "address_line_1", label: "House#, block, lot, apt, suite, unit, building, floor, etc", autoComplete: "address-line1", wide: true },
      { key: "address_street", label: "Street address, village, etc", autoComplete: "address-line2", wide: true },
      { key: "address_barangay", label: "Barangay" },
      { key: "address_city", label: "City/Municipality", autoComplete: "address-level2" },
      { key: "address_province", label: "Province", autoComplete: "address-level1" },
      { key: "address_zip_code", label: "Zip code", autoComplete: "postal-code" },
    ],
  },
];

const ProfilePage = () => {
  const { data, isLoading, isError, refetch } = useAuthProfile();
  const updateProfile = useUpdateProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({});
  const [saveError, setSaveError] = useState("");
  const saving = useRef(false);
  const editButton = useRef(null);
  const profile = data?.profile;

  const handleEdit = () => {
    setEditedProfile({ ...profile });
    setSaveError("");
    setIsEditing(true);
  };

  const finishEditing = () => {
    setIsEditing(false);
    setSaveError("");
    requestAnimationFrame(() => editButton.current?.focus());
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving.current || profile?.role !== "admin") return;
    if (![editedProfile.first_name, editedProfile.last_name, editedProfile.phone].every((value) => String(value ?? "").trim())) {
      setSaveError("Please fill in all required fields");
      return;
    }
    saving.current = true;
    setSaveError("");
    try {
      await updateProfile.mutateAsync(editedProfile);
      finishEditing();
      toast.success("Profile updated successfully!");
    } catch (error) {
      setSaveError(error?.message || "Unable to save your profile. Please try again.");
    } finally {
      saving.current = false;
    }
  };

  return (
    <div className="w-full min-w-0 max-w-5xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">User Profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">Manage your personal information</p>
        </div>
        {!isLoading && !isError && !isEditing && profile?.role === "admin" && (
          <Button ref={editButton} onClick={handleEdit} className="h-11 shrink-0 gap-2 rounded-lg">
            <Edit aria-hidden="true" className="size-4" />Edit Profile
          </Button>
        )}
      </header>

      {isLoading ? (
        <div role="status" className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">Loading profile...</div>
      ) : isError ? (
        <div role="alert" className="space-y-4 rounded-2xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">Unable to load your profile. Please try again.</p>
          <Button variant="outline" className="h-11" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : !profile ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">No user found.</p>
      ) : (
        <form onSubmit={handleSave} className="overflow-hidden rounded-2xl border bg-card">
          {isEditing && <p className="border-b bg-muted/30 px-5 py-4 text-sm text-muted-foreground sm:px-6">Fields marked <span aria-hidden="true" className="text-destructive">*</span><span className="sr-only">with an asterisk</span> are required.</p>}
          <div className="divide-y divide-border">
            {sections.map(({ title, fields }) => (
              <section key={title} aria-labelledby={`profile-${fields[0].key}`} className="p-5 sm:p-6">
                <h2 id={`profile-${fields[0].key}`} className="mb-5 text-base font-semibold">{title}</h2>
                {isEditing ? (
                  <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                    {fields.map(({ key, label, required, type, autoComplete, wide }) => (
                      <div key={key} className={`min-w-0 space-y-2 ${wide ? "sm:col-span-2" : ""}`}>
                        <Label htmlFor={`profile-field-${key}`} className="text-sm leading-relaxed">
                          {label}{required && <span aria-hidden="true" className="text-destructive">*</span>}
                        </Label>
                        <Input
                          id={`profile-field-${key}`}
                          name={key}
                          type={type || "text"}
                          autoComplete={autoComplete}
                          required={required}
                          autoFocus={key === "first_name"}
                          disabled={updateProfile.isPending}
                          value={editedProfile[key] ?? ""}
                          onChange={(event) => setEditedProfile((previous) => ({ ...previous, [key]: event.target.value }))}
                          className="h-11 min-w-0 rounded-lg bg-background text-base caret-primary sm:text-sm"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                    {fields.map(({ key, label, wide }) => (
                      <div key={key} className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
                        <dt className="text-sm leading-relaxed text-muted-foreground">{label}</dt>
                        <dd className={`mt-1 break-words text-sm leading-relaxed ${profile[key] ? "font-medium" : "text-muted-foreground"}`}>{profile[key] || "Not provided"}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            ))}
          </div>
          {isEditing && (
            <div className="space-y-4 border-t bg-muted/30 px-5 py-4 sm:px-6">
              {saveError && <p role="alert" className="break-words text-sm text-destructive">{saveError}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" onClick={finishEditing} disabled={updateProfile.isPending} variant="outline" className="h-11 gap-2 rounded-lg"><X aria-hidden="true" className="size-4" />Cancel</Button>
                <Button type="submit" disabled={updateProfile.isPending} className="h-11 gap-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"><Save aria-hidden="true" className="size-4" />{updateProfile.isPending ? "Saving..." : "Save Changes"}</Button>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
};

export default ProfilePage;
