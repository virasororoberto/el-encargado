-- Pausa los productos con el precio claramente mal cargado y le deja un aviso al local
-- en Mi Local. Cuando el local corrige el precio y guarda, el aviso se borra y el
-- producto vuelve a activarse solo. No borra nada.
-- Criterio: precio mayor a $5.000.000 o menor a $100.

alter table public.productos add column if not exists aviso_admin text;

update public.productos
set estado = 'PAUSADO',
    aviso_admin = 'Lo pausamos porque el precio parece mal cargado ($' || to_char(precio, 'FM999G999G999G999G999G999G999') || '). Corregí el precio y guardalo para que vuelva a verse.'
where coalesce(upper(estado), 'ACTIVO') <> 'ELIMINADO'
  and (precio > 5000000 or (precio > 0 and precio < 100));

-- Para ver qué quedó pausado:
select local, titulo, precio, estado, aviso_admin
from public.productos
where aviso_admin is not null
order by local;
