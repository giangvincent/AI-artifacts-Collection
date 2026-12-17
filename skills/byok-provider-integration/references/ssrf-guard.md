# SSRF guard for user-supplied provider base URLs

A BYOK base URL is attacker-controlled input that the server fetches. Validate it before every server-side call, on the service that stores it and on the service that fetches it.

## Address classes to refuse (unless private hosts are explicitly enabled)

| Class | Examples | Why |
| --- | --- | --- |
| IPv4 loopback / this-network | `127.0.0.1`, `0.0.0.0`, `0.x` | Local services |
| IPv4 private | `10/8`, `172.16/12`, `192.168/16` | Internal networks |
| IPv4 link-local | `169.254.0.0/16` | Cloud metadata (`169.254.169.254`) |
| IPv4 CGNAT | `100.64/10` | Carrier/internal reachability |
| IPv6 loopback / unspecified | `::1`, `::` | Local services |
| IPv6 ULA | `fc00::/7` (`fc`, `fd`) | Internal networks |
| IPv6 link-local | `fe80::/10` (`fe8`–`feb`) | Link-local, metadata |
| IPv4-mapped IPv6 | `::ffff:127.0.0.1` | Must be unwrapped to IPv4 first |
| Local names | `localhost`, `*.localhost`, `*.local`, `*.internal` | Resolve locally |
| Non-http(s) schemes | `file:`, `ftp:`, `javascript:` | Not model endpoints |

Plain `http:` is also refused for public hosts; it is only allowed together with private hosts when the deployment opts in.

## Required algorithm

1. Parse the URL. Reject anything that is not `http:`/`https:`.
2. Take the hostname. Strip surrounding IPv6 brackets, lowercase it.
3. If it is an IP literal, classify it directly (after unwrapping `::ffff:`).
4. Otherwise resolve **A and AAAA** records (never an IPv4-only helper) and classify every returned address.
5. Refuse if any address is in a denied class. Treat an empty answer as unverified, not public.
6. Trim a pasted route suffix (`/chat/completions`, `/models`, `/messages`, ...) down to the API root, and drop a trailing slash.

DNS rebinding remains a TOCTOU gap: for high-risk surfaces pin the resolved IP or front the fetch with a filtering proxy.

## Test matrix

```
accept:  https://api.openai.com/v1
accept:  https://gateway.example.com/openai/v1
accept:  https://gateway.example.com/v1/
refuse:  http://127.0.0.1:11434
refuse:  http://[::1]:11434/v1
refuse:  https://[::ffff:127.0.0.1]/v1
refuse:  https://169.254.169.254/latest/meta-data
refuse:  https://10.0.0.1/v1
refuse:  https://192.168.1.5/v1
refuse:  https://172.20.0.1/v1
refuse:  https://0.0.0.0/v1
refuse:  http://localhost:11434/v1
refuse:  https://internal.example.com/v1   (resolves to 10.0.0.5)
refuse:  ftp://example.com/v1
refuse:  not a url
accept:  http://127.0.0.1:11434/v1          (only with private hosts enabled)
```

Inject the resolver in unit tests so no test depends on real DNS.

## Language notes

- PHP: `gethostbynamel()` is IPv4-only. Use it plus `dns_get_record($host, DNS_AAAA)`; handle `parse_url()` returning `[::1]` with brackets.
- Node: `dns.lookup(host, { all: true })` returns both families; `new URL()` keeps IPv6 brackets in `hostname`.
