-- Create quick_actions table
CREATE TABLE public.quick_actions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text text NOT NULL,
  icon text NOT NULL DEFAULT 'BarChart3',
  completed boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.quick_actions ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own actions"
ON public.quick_actions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own actions"
ON public.quick_actions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own actions"
ON public.quick_actions
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own actions"
ON public.quick_actions
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_quick_actions_updated_at
BEFORE UPDATE ON public.quick_actions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();