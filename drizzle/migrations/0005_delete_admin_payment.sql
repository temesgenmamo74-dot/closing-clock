CREATE OR REPLACE FUNCTION public.delete_admin_payment(_id uuid, _reduce_access boolean DEFAULT true)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_payment public.payments%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO v_payment FROM public.payments WHERE id = _id FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF coalesce(_reduce_access, true) THEN
   UPDATE public.profiles SET paid_until = paid_until - make_interval(days => v_payment.days)
   WHERE id = v_payment.user_id AND paid_until IS NOT NULL;
 END IF;
 DELETE FROM public.payments WHERE id = _id;
 RETURN true;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.delete_admin_payment(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.delete_admin_payment(uuid, boolean) TO authenticated, service_role;