import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { BarChart3, Target, AlertTriangle, TrendingUp, Clock } from "lucide-react";

interface AddActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (text: string, icon: string) => Promise<void>;
  editAction?: { id: string; text: string; icon: string } | null;
  onUpdate?: (id: string, text: string, icon: string) => Promise<void>;
}

const iconOptions = [
  { value: "BarChart3", label: "Bar Chart", icon: BarChart3 },
  { value: "Target", label: "Target", icon: Target },
  { value: "AlertTriangle", label: "Alert", icon: AlertTriangle },
  { value: "TrendingUp", label: "Trending Up", icon: TrendingUp },
  { value: "Clock", label: "Clock", icon: Clock },
];

export const AddActionDialog = ({ open, onOpenChange, onAdd, editAction, onUpdate }: AddActionDialogProps) => {
  const [text, setText] = useState(editAction?.text || "");
  const [icon, setIcon] = useState(editAction?.icon || "BarChart3");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setIsSubmitting(true);
    try {
      if (editAction && onUpdate) {
        await onUpdate(editAction.id, text.trim(), icon);
      } else {
        await onAdd(text.trim(), icon);
      }
      setText("");
      setIcon("BarChart3");
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving action:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{editAction ? "Edit Action" : "Add New Priority Action"}</DialogTitle>
          <DialogDescription>
            {editAction ? "Update your priority action" : "Create a new action item for today's priorities"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="text">Action Description</Label>
              <Input
                id="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g., Review high-value invoices"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="icon">Icon</Label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {iconOptions.map((option) => {
                    const IconComponent = option.icon;
                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <IconComponent className="w-4 h-4" />
                          <span>{option.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : editAction ? "Update" : "Add Action"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
