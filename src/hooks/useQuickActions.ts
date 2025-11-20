import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface QuickAction {
  id: string;
  text: string;
  icon: string;
  completed: boolean;
}

export const useQuickActions = () => {
  const [actions, setActions] = useState<QuickAction[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchActions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setActions([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("quick_actions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setActions(data || []);
    } catch (error) {
      console.error("Error fetching actions:", error);
      toast({
        title: "Error",
        description: "Failed to load actions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActions();
  }, []);

  const addAction = async (text: string, icon: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please sign in to add actions",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase.from("quick_actions").insert({
        user_id: user.id,
        text,
        icon,
        completed: false,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Action added successfully",
      });

      await fetchActions();
    } catch (error) {
      console.error("Error adding action:", error);
      toast({
        title: "Error",
        description: "Failed to add action",
        variant: "destructive",
      });
    }
  };

  const updateAction = async (id: string, text: string, icon: string) => {
    try {
      const { error } = await supabase
        .from("quick_actions")
        .update({ text, icon })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Action updated successfully",
      });

      await fetchActions();
    } catch (error) {
      console.error("Error updating action:", error);
      toast({
        title: "Error",
        description: "Failed to update action",
        variant: "destructive",
      });
    }
  };

  const toggleAction = async (id: string) => {
    try {
      const action = actions.find((a) => a.id === id);
      if (!action) return;

      const { error } = await supabase
        .from("quick_actions")
        .update({ completed: !action.completed })
        .eq("id", id);

      if (error) throw error;

      setActions(actions.map((a) => (a.id === id ? { ...a, completed: !a.completed } : a)));
    } catch (error) {
      console.error("Error toggling action:", error);
      toast({
        title: "Error",
        description: "Failed to update action",
        variant: "destructive",
      });
    }
  };

  const deleteAction = async (id: string) => {
    try {
      const { error } = await supabase.from("quick_actions").delete().eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Action deleted successfully",
      });

      await fetchActions();
    } catch (error) {
      console.error("Error deleting action:", error);
      toast({
        title: "Error",
        description: "Failed to delete action",
        variant: "destructive",
      });
    }
  };

  return {
    actions,
    loading,
    addAction,
    updateAction,
    toggleAction,
    deleteAction,
    refreshActions: fetchActions,
  };
};
