import UserProfileForm from "@/components/userProfileForm";
import UsersDirectory from "@/components/usersDirectory";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFetchAllUsers, useUpdateUsers } from "@/api/users";
import { TableSkeleton } from "@/components/TableSkeleton";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function UsersPage() {
  const { data: users, isLoading, isError, refetch } = useFetchAllUsers();
  const updateSingleUser = useUpdateUsers();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saveConfirm, setSaveConfirm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    address_line_1: "",
    address_street: "",
    address_barangay: "",
    address_zip_code: "",
    address_city: "",
    address_province: "",
    role: "",
    phone: "",
  });

  const handleOpenDialog = (user) => {
    if (user) {
      setEditingUser(user);
      setFormData(user);
    } else {
      setEditingUser(null);
      setFormData({
        first_name: "",
        middle_name: "",
        last_name: "",
        address_line_1: "",
        address_street: "",
        address_barangay: "",
        address_zip_code: "",
        address_city: "",
        address_province: "",
        role: "",
        phone: "",
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (updateSingleUser.isPending) return;
    setDialogOpen(false);
    setEditingUser(null);
    setSaveConfirm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!editingUser || updateSingleUser.isPending) return;
    try {
      await updateSingleUser.mutateAsync(formData);
      toast.success("User updated successfully");
      setDialogOpen(false);
      setEditingUser(null);
      setSaveConfirm(false);
    } catch (error) {
      toast.error(error.message || "Unable to save changes. Please try again.");
    }
  };

  if (isLoading) return (
    <div role="status" aria-label="Loading users" className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
      <TableSkeleton />
    </div>
  );
  if (isError) return (
    <section role="alert" className="space-y-4 rounded-xl border p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
      <p className="text-sm text-muted-foreground">Unable to load users. Please try again.</p>
      <Button variant="outline" className="h-11" onClick={() => refetch()}>Try again</Button>
    </section>
  );

  return (
    <div className="min-w-0 w-full space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage members, staff, and administrators
          </p>
        </div>
      </div>

      <UsersDirectory users={users} onEdit={handleOpenDialog} />

      {/* Add/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => { if (!open) handleCloseDialog(); }}
      >
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl p-0 md:max-w-3xl">
          <UserProfileForm
            data={formData}
            editing={Boolean(editingUser)}
            setData={setFormData}
            onCancel={handleCloseDialog}
            onSave={() => setSaveConfirm(true)}
            pending={updateSingleUser.isPending}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={saveConfirm} onOpenChange={(open) => { if (!updateSingleUser.isPending) setSaveConfirm(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Save?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to save these changes?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogAction
              disabled={updateSingleUser.isPending}
              onClick={handleSubmit}
              className="h-11 bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {updateSingleUser.isPending ? "Saving..." : "Yes"}
            </AlertDialogAction>
            <AlertDialogCancel className="h-11" disabled={updateSingleUser.isPending}>No</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
