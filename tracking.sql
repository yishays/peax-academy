-- Register the Peax Academy course so its anonymous visits are counted in the dashboard
insert into public.courses (id, title, url, kind)
values ('peax-edge-processor', 'Peax Academy · Splunk Edge Processor', 'https://yishays.github.io/peax-academy/', 'page')
on conflict (id) do update set title = excluded.title, url = excluded.url;
