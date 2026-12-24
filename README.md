# Saraswati Trading Company websites

Three versions of the same site, built from one set of content.

| Folder | Version |
| --- | --- |
| `basic/` | One page |
| `business/` | Product pages, samples, price enquiry, Hindi page, PDF catalogue |
| `premium/` | Animated version |

Do not edit those folders by hand. Change `src/content.py` (facts and words) or `src/css`, `src/js`, then:

```
python src/made.py     # only when names, photos or contact details change (icons, share images, PDF)
python src/build.py
sh src/tests/all.sh . shots
```

The site address is `BASE` in `src/content.py`. Change it before moving to the client's own domain.
