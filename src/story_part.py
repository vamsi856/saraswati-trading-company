"""The mango story on the premium amchoor page: whole mango, fresh slices, dry slices. story(root) returns the finished, still HTML.
The small script decides before anything is painted whether the story runs (class run: the section is tall and its picture is held).
If story.js never arrives, the class goes again and the three drawings simply stand there. story.js repeats STILL."""
STILL="(prefers-reduced-motion: reduce),(min-width:801px) and (max-height:579px),(max-width:800px) and (max-height:519px)"


def story(root):
    im = lambda k, alt: f'<img src="{root}gl/{k}.webp" alt="{alt}" width="900" height="700" loading="lazy" decoding="async">'
    return f'''<section class="story" id="story"><script>(s=>{{if(!matchMedia("{STILL}").matches&&!navigator.connection?.saveData)s.classList.add("run");addEventListener("load",()=>s.dataset.on||s.classList.remove("run"))}})(document.currentScript.parentNode)</script><div class="story-in">{im("dry-1", "Drawing of a whole green mango")}{im("story-cut", "Drawing of eight fresh, peeled, pale green slices")}{im("dry-3", "The same eight slices, dried and light brown")}</div></section>
'''
