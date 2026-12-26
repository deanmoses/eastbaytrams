# The eastbaytrams.org zone. Cloudflare Registrar made it when the domain was registered and holds its nameservers, so
# the zone is named here by its id and never created or destroyed. Naming it, in place of looking it up, spares the
# token the permission to read zones.
locals {
  eastbaytrams_zone_id = "c188ed0b553d809625ef1e48d69ee444"
}

locals {
  eastbaytrams_records = [
    # The domain sends no mail, and these three say so, so that a message claiming to come from it is refused: no
    # server may send for it, no signing key is valid, and a receiver should reject whatever fails those checks, with
    # an exact match of the domain required. A mail service, when the campaign takes one, replaces the first two with
    # its own.
    { name = "eastbaytrams.org", type = "TXT", content = "v=spf1 -all" },
    { name = "*._domainkey.eastbaytrams.org", type = "TXT", content = "v=DKIM1; p=" },
    { name = "_dmarc.eastbaytrams.org", type = "TXT", content = "v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s" },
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
  proxied  = false
  # The records change rarely, so an hour's caching costs little. Lower it an hour ahead of a change that may need
  # undoing fast.
  ttl = 3600
}
