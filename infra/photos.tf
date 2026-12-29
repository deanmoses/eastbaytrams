# The historic photographs the site shows, which data/rail/photos/ holds a record of each. They are kept out of git: the originals are large,
# and some are under a license that the repo's own does not cover. photos/CLAUDE.md says what goes in each bucket and
# how.

# The copies the site shows, cut and sized for the web. Everything in this bucket is public, at the address below.
resource "cloudflare_r2_bucket" "photos_derived" {
  account_id    = local.account_id
  name          = "photos-derived"
  location      = "wnam"
  storage_class = "Standard"
}

# Each photograph as its holder served it, kept so that a web copy can be made again after the holder's address has
# gone. Private: it has no address.
resource "cloudflare_r2_bucket" "photos_originals" {
  account_id    = local.account_id
  name          = "photos-originals"
  location      = "wnam"
  storage_class = "Standard"
}

# The public address of the web copies. Attaching it has Cloudflare make the DNS record and the certificate, so
# local.eastbaytrams_records holds no record for it.
resource "cloudflare_r2_custom_domain" "photos" {
  account_id  = local.account_id
  bucket_name = cloudflare_r2_bucket.photos_derived.name
  domain      = "photos.eastbaytrams.org"
  zone_id     = local.eastbaytrams_zone_id
  enabled     = true
  min_tls     = "1.2"
}
