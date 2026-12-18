import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, park_directory


class DirectoryTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "web" / "parks.json").read_text())

    def test_extra_entry_supports_safe_html_and_json(self):
        new = dict(self.data["parks"][0], name="Example </script> & place", id="new-park")
        self.data["parks"].append(new)
        page = park_directory("{{PARKS}}\n{{DIRECTORY}}", self.data)
        self.assertNotIn("</script>", page)
        self.assertIn("Example &lt;/script&gt; &amp; place", page)
        self.assertEqual(json.loads(page.splitlines()[0])["parks"][-1], new)

    def test_bad_sources_and_accidental_duplicates_fail_the_build(self):
        for change in ({}, {"id":"new", "url":"javascript:void(0)"}, {"id":"new", "province":"XX"},
                       {"id":"new", "lat":-80}, {"id":"new", "kinds":["maybe"]}):
            with self.subTest(change=change):
                bad = dict(self.data["parks"][0], **change)
                with self.assertRaises(ValueError):
                    park_directory("", dict(self.data, parks=self.data["parks"]+[bad]))
