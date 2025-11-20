import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { LucideIcon, Pencil, Trash2 } from "lucide-react";

interface QuickActionItemProps {
  icon: LucideIcon;
  text: string;
  completed: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const QuickActionItem = ({ icon: Icon, text, completed, onToggle, onEdit, onDelete }: QuickActionItemProps) => {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors group">
      <Checkbox checked={completed} onCheckedChange={onToggle} />
      <Icon className="w-4 h-4 text-muted-foreground" />
      <span className={`flex-1 ${completed ? 'line-through text-muted-foreground' : ''}`}>
        {text}
      </span>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onEdit}
        >
          <Pencil className="w-3 h-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onDelete}
        >
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};
