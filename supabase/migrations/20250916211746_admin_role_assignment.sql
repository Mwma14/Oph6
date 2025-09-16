-- Create function to automatically assign admin role to specific email
CREATE OR REPLACE FUNCTION public.assign_admin_role()
RETURNS TRIGGER AS $$
BEGIN
  -- Automatically assign admin role to specific admin email
  IF NEW.email = 'thewayofthedragg@gmail.com' THEN
    NEW.role = 'admin';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to run before insert on users table
CREATE TRIGGER assign_admin_role_trigger
  BEFORE INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_admin_role();

-- Also ensure existing admin user has correct role (if they exist)
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'thewayofthedragg@gmail.com' AND role != 'admin';