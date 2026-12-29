# The eastbaytrams.org zone. Cloudflare Registrar made it when the domain was registered and holds its nameservers, so
# the zone is named here by its id and never created or destroyed. Naming it, in place of looking it up, spares the
# token the permission to read zones.
locals {
  eastbaytrams_zone_id = "c188ed0b553d809625ef1e48d69ee444"
}

locals {
  eastbaytrams_records = [
    # Mail to the domain goes to Mailcast, which forwards each address to a private inbox. Mailcast's dashboard holds
    # the addresses and where each forwards, and nothing here names them.
    { name = "eastbaytrams.org", type = "MX", content = "mx1.mailcast.io", priority = 10 },
    { name = "eastbaytrams.org", type = "MX", content = "mx2.mailcast.io", priority = 20 },
    # Mail from the domain is sent through Mailcast's SMTP server and no other: its servers are the only ones that may
    # send for the domain, and the two names below point at the keys it signs with. The record's form, the ~all
    # included, is the one Mailcast's DNS check asks for.
    { name = "eastbaytrams.org", type = "TXT", content = "v=spf1 include:spf.mailcast.io ~all" },
    { name = "mailcast._domainkey.eastbaytrams.org", type = "CNAME", content = "dkim.mailcast.io" },
    { name = "mailcast2._domainkey.eastbaytrams.org", type = "CNAME", content = "dkim2.mailcast.io" },
    # No other signing key is valid: a name that has its own record, as the two above do, is not answered by this one.
    { name = "*._domainkey.eastbaytrams.org", type = "TXT", content = "v=DKIM1; p=" },
    # A receiver should reject a message that claims to come from the domain and fails those checks, with an exact
    # match of the domain required. Mailcast signs as the domain itself, so its mail passes.
    { name = "_dmarc.eastbaytrams.org", type = "TXT", content = "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s" },
    # Google Search Console's proof that the campaign owns the domain, which Google put here itself with the owner's
    # leave. Google reads it again from time to time, so removing it loses the Search Console property. The quotes are
    # part of the value as Google wrote it.
    { name = "eastbaytrams.org", type = "TXT", content = "\"google-site-verification=wO87fqO3vghq59JTEfTOq0djuqYDAa3cOKR8b9OZpew\"" },
    # www has nothing behind it: the redirect below answers at Cloudflare's edge before any server is asked. 100:: is
    # the address that discards whatever is sent to it, there because a proxied name must have a record.
    { name = "www.eastbaytrams.org", type = "AAAA", content = "100::", proxied = true },
  ]
}

resource "cloudflare_dns_record" "eastbaytrams" {
  for_each = { for record in local.eastbaytrams_records : "${record.name} ${record.type} ${record.content}" => record }
  zone_id  = local.eastbaytrams_zone_id
  name     = each.value.name
  type     = each.value.type
  # Cloudflare stores a target in lower case and would otherwise show a change on every plan. TXT values are data,
  # whose case is part of them.
  content  = each.value.type == "TXT" ? each.value.content : lower(each.value.content)
  priority = lookup(each.value, "priority", null)
  proxied  = lookup(each.value, "proxied", false)
  # The records change rarely, so an hour's caching costs little. Lower it an hour ahead of a change that may need
  # undoing fast. A proxied record's is Cloudflare's to set, which 1 says.
  ttl = lookup(each.value, "proxied", false) ? 1 : 3600
}

# A request over plain HTTP is answered with a redirect to the same address over HTTPS, on every proxied name in the
# zone, which the site is.
resource "cloudflare_zone_setting" "eastbaytrams_always_use_https" {
  zone_id    = local.eastbaytrams_zone_id
  setting_id = "always_use_https"
  value      = "on"
}

# TLS 1.0 and 1.1 are refused. Every browser the site could matter to has spoken 1.2 for a decade.
resource "cloudflare_zone_setting" "eastbaytrams_min_tls_version" {
  zone_id    = local.eastbaytrams_zone_id
  setting_id = "min_tls_version"
  value      = "1.2"
}

# Every answer tells the browser to use HTTPS for this domain and its subdomains for the next six months without
# asking first, which covers the one plain request the redirect above cannot: the first. So for as long as this is on,
# and six months after, every name under the domain must answer over HTTPS. Preload is off: it puts the domain on a list
# shipped inside browsers, which takes months to leave. Each answer also tells the browser to trust the content type it
# is given, never to guess one.
resource "cloudflare_zone_setting" "eastbaytrams_security_header" {
  zone_id    = local.eastbaytrams_zone_id
  setting_id = "security_header"
  value = {
    strict_transport_security = {
      enabled            = true
      max_age            = 15552000
      include_subdomains = true
      preload            = false
      nosniff            = true
    }
  }
}

# The site has one address, the bare domain, and www sends a browser there for good, keeping the path and the query.
# A request over plain HTTP is sent straight to HTTPS in the same step.
resource "cloudflare_ruleset" "eastbaytrams_redirects" {
  zone_id = local.eastbaytrams_zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_request_dynamic_redirect"
  rules = [
    {
      description = "www to the bare domain"
      action      = "redirect"
      expression  = "(http.host eq \"www.eastbaytrams.org\")"
      action_parameters = {
        from_value = {
          status_code           = 301
          preserve_query_string = true
          target_url = {
            expression = "concat(\"https://eastbaytrams.org\", http.request.uri.path)"
          }
        }
      }
    },
  ]
}

# A browser keeps the site's built files for a year without asking again. The build names each file under
# /app/immutable/ after its contents, so a changed file has a new name. It is a rule here and not a line in
# site/static/_headers because Cloudflare puts that file's headers on a "not found" answer too, and while a deploy
# spreads a browser can ask for a file that is not there yet: it would keep the "not found" for the year. So this
# matches a file that was found (200) or that the browser already holds (304), and nothing else.
resource "cloudflare_ruleset" "eastbaytrams_response_headers" {
  zone_id = local.eastbaytrams_zone_id
  name    = "default"
  kind    = "zone"
  phase   = "http_response_headers_transform"
  rules = [
    {
      ref         = "cache_built_files"
      description = "A year's caching for the site's built files, once found"
      action      = "rewrite"
      expression  = "(http.host eq \"eastbaytrams.org\" and starts_with(http.request.uri.path, \"/app/immutable/\") and http.response.code in {200 304})"
      action_parameters = {
        headers = {
          "Cache-Control" = {
            operation = "set"
            value     = "public, max-age=31536000, immutable"
          }
        }
      }
    },
  ]
}

# The zone's answers are signed, and the registry publishes the key that checks them, so a resolver can tell a forged
# answer from a real one. Cloudflare Registrar hands the key to the registry by itself. Never set this to anything but
# active without a plan for the registry's copy of the key: turning signing off while the registry still publishes it
# makes the whole domain fail to resolve for every checking resolver.
resource "cloudflare_zone_dnssec" "eastbaytrams" {
  zone_id = local.eastbaytrams_zone_id
  status  = "active"
}
