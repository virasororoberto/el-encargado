-- Acceso directo a Marketplace (Mi Local › Tu sección comercial con IA).
-- Crea la configuración con el enlace que ya usan los locales, activada.
-- Después se cambia desde El Encargado › Portal › Configuración comercial con IA.
insert into public.portal_config (clave, valor)
select 'marketplace_acceso', '{"url":"https://www.facebook.com/marketplace/create/item/","activo":true}'
where not exists (select 1 from public.portal_config where clave = 'marketplace_acceso');
