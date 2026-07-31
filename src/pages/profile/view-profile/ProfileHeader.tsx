import { Edit, Save, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProfileHeaderProps {
  isEditing: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onEdit: () => void;
  onSave: () => void;
}

export function ProfileHeader(props: ProfileHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <User className="h-6 w-6" />
          My Profile
        </h1>
        <p className="text-muted-foreground">
          View and manage your personal information
        </p>
      </div>

      {!props.isEditing ? (
        <Button onClick={props.onEdit} className="gap-2" permissionIgnore>
          <Edit className="h-4 w-4" />
          Edit Profile
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button type="button" onClick={props.onSave} className="gap-2" disabled={props.isSaving} permissionIgnore>
            {props.isSaving ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={props.onCancel} className="gap-2" disabled={props.isSaving} permissionIgnore>
            <X className="h-4 w-4" />
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
