"""Everything the three sites say. Change a fact here, then run build.py."""
BASE = "https://vamsi856.github.io/saraswati-trading-company/"
CO = dict(name="Saraswati Trading Company", person="Rounak Agrawal", phone="+91 89591 90161", tel="+918959190161",
          wa="918959190161", email="agrawalrounak@gmail.com", street="Hotel Satkar Gali", city="Raipur", state="Chhattisgarh")
MAP = "https://www.google.com/maps/search/?api=1&query=Hotel+Satkar+Gali+Raipur+Chhattisgarh"
MAP_EMBED = "https://www.google.com/maps?q=Hotel+Satkar+Gali+Raipur+Chhattisgarh&output=embed"

# Names describe what the photo shows. They are not official grades: the client should confirm or rename them.
SAMPLES = [
 ("light","Light brown slices","Thin to medium slices with a light brown, dry surface.","Light"),
 ("golden","Golden brown slices","Mixed lengths, golden to mid brown, with a few wide pieces.","Medium"),
 ("red","Reddish brown slices","Slim, even slices with a warm reddish brown colour.","Medium"),
 ("pale","Pale slices","The lightest sample here, cream to straw in colour.","Light"),
 ("dark","Dark brown slices","Narrow, curled slices with a deep brown colour.","Dark"),
 ("broad","Broad dark cut","Large, wide pieces, dark at the edges and lighter inside.","Dark"),
 ("mixed","Mixed broad cut","Broad pieces and thin slices together, light and dark.","Dark"),
 ("halves","Dried halves","Whole dried halves, many with the kernel shell still visible.","Medium"),
]
PRODUCTS = [
 dict(key="amchoor",name="Amchoor",hi="अमचूर",line="Sun-dried slices of green, unripe mango.",
      lead="Dried slices of green mango, the sour base of amchoor powder.",
      title="Amchoor (dried mango slices) supplier in Raipur",
      desc="Amchoor from Saraswati Trading Company, Raipur: dried green mango slices in light, golden, reddish and dark lots. See photos and ask for today's price.",
      about=["Amchoor starts as green, unripe mango. The fruit is usually peeled, then sliced and dried until it turns light and brittle, then sold as slices or ground into a sour powder.",
             "Colour, cut and cleanliness decide the price. Lighter slices give a lighter powder. Broad and dark cuts suit buyers who grind for blends, where colour matters less."],
      ask=["The colour you need: light, medium or dark","Slices or broad cut","Quantity and delivery city","Whether you will grind it or sell it whole"],
      uses=["Amchoor powder","Chaat and spice blends","Pickles and chutneys","Dals and curries"]),
 dict(key="tamarind",name="Tamarind",hi="इमली",line="The sour pod behind sambar, chutney and rasam.",
      lead="Tamarind for kitchens, spice makers and wholesale buyers.",
      title="Tamarind (imli) supplier in Raipur",
      desc="Tamarind (imli) from Saraswati Trading Company, Raipur, Chhattisgarh. Tell us the form and quantity you need and ask for today's price.",
      about=["Tamarind is the pulp inside the brown pods of the tamarind tree. The shell is cracked away and the sticky, sour pulp is pressed and packed.",
             "Fresh pulp is reddish brown and darkens as it is stored, so colour tells you a lot about age. Buyers usually also ask how much seed, fibre and shell is left in."],
      ask=["With seed or without seed","The colour you will accept","Quantity and delivery city","How you want it packed"],
      uses=["Sambar and rasam","Chutneys and sauces","Tamarind paste","Sweets and drinks"]),
 dict(key="oilcakes",name="Oilcakes",hi="खली",line="Pressed cake left after oil is taken from seed.",
      lead="Pressed oilseed cake for feed and farm buyers.",
      title="Oilcake (khali) supplier in Raipur",
      desc="Oilcakes (khali) from Saraswati Trading Company, Raipur, Chhattisgarh. Tell us the seed and the use, and ask what is available today.",
      about=["When oil is pressed out of seed, the solid part that stays behind is the oilcake, called khali in Hindi. It is sold in cakes, broken pieces or meal.",
             "Different seeds make very different cakes. Some are used as cattle feed, others only as organic manure, so always tell us what it is for."],
      ask=["Which seed the cake should come from","Feed or manure","Cake, broken pieces or meal","Quantity and delivery city"],
      uses=["Cattle feed","Organic manure","Feed mixing"]),
]
# premium form: what the buyer may add, and what happens to it
USES = ["Grinding","Selling on","Animal feed","Manure","Not sure yet"]
FORM_NOTE = "WhatsApp or email opens with this message ready, and you press Send. This site does not store it. We use your details only to answer you."
HI_NOTE = "WhatsApp में संदेश तैयार मिलेगा। Send आपको खुद दबाना है। यह साइट उसे सेव नहीं करती। आपकी जानकारी सिर्फ़ आपको जवाब देने के लिए है।"
FAQ = [
 ("What is amchoor?","Amchoor is green, unripe mango that has been sliced and dried. Ground up, it becomes the sour powder used in chaat, dals and spice blends."),
 ("Will I get exactly what is in the photos?","Farm and forest produce changes from lot to lot. Ask us for a photo or video of the lot that is available now before you decide."),
 ("How do I get a price?","Send the product, quantity and delivery city on WhatsApp or by email. Prices move with the season and the quality, so we quote for each enquiry."),
 ("Is there a minimum quantity?","It depends on the product and what is in stock. Tell us how much you need and we will say if we can supply it."),
 ("Which oilcakes do you sell?","Tell us which seed you want and whether it is for feed or manure. We will tell you what is available."),
 ("Where are you?","Hotel Satkar Gali, Raipur, Chhattisgarh. Please call before you visit."),
]
STEPS = [("Tell us what you need","Product, quantity and delivery city."),
         ("See the current lot","Ask for a photo or video of what is in stock."),
         ("Agree the price","We confirm the rate, packing and transport with you."),
         ("Take delivery","Collect it in Raipur or have it sent, as agreed.")]
