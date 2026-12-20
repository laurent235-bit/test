BEGIN;
UPDATE public.recettes_chef_v2 AS r SET ingredients_precis = v.ingredients::jsonb FROM (VALUES
(1275, 'Salade de charcuterie et crudités', '{"version": 1, "obligatoires": [["jambon cuit", "jambon cru", "saucisson sec"], ["salade"], ["tomate", "concombre", "carotte"]]}'),
(1276, 'Assiette de charcuterie et cornichons', '{"version": 1, "obligatoires": [["jambon cuit", "jambon cru", "saucisson sec"], ["pain", "pain mie"], ["cornichon"]]}'),
(1277, 'Tartines de pâté et cornichons', '{"version": 1, "obligatoires": [["pain", "pain mie"], ["pate charcutier"], ["cornichon"]]}'),
(1420, 'Omelette garnie du frigo', '{"version": 1, "obligatoires": [["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit", "fromage rape", "lardons"]]}'),
(1421, 'Gratin de pâtes aux restes', '{"version": 1, "obligatoires": [["pate"], ["fromage rape", "comte", "mozzarella"], ["creme", "bechamel"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit"]]}'),
(1422, 'Riz sauté du frigo', '{"version": 1, "obligatoires": [["riz"], ["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1423, 'Soupe de fond de frigo', '{"version": 1, "obligatoires": [["pomme de terre"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"], ["oignon"]]}'),
(1424, 'Quiche du frigo', '{"version": 1, "obligatoires": [["pate brisee", "pate feuilletee"], ["oeuf"], ["creme"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit", "fromage rape", "lardons"]]}'),
(1425, 'Tartines gratinées aux restes', '{"version": 1, "obligatoires": [["pain", "pain mie"], ["fromage rape", "comte", "mozzarella"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit"]]}'),
(1426, 'Poêlée complète anti-gaspi', '{"version": 1, "obligatoires": [["pomme de terre"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"], ["oeuf", "jambon cuit", "saucisse"]]}'),
(1427, 'Salade composée anti-gaspi', '{"version": 1, "obligatoires": [["salade"], ["tomate", "concombre", "carotte"], ["oeuf", "thon", "jambon cuit"]]}'),
(1430, 'Pâtes aux restes de légumes', '{"version": 1, "obligatoires": [["pate"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1431, 'Croque-monsieur aux restes', '{"version": 1, "obligatoires": [["pain mie"], ["fromage rape", "comte", "mozzarella"], ["jambon cuit", "poulet"]]}'),
(1432, 'Cake salé aux restes', '{"version": 1, "obligatoires": [["oeuf"], ["farine"], ["levure chimique"], ["lait"], ["huile neutre"], ["fromage rape", "comte", "mozzarella"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit"]]}'),
(1568, 'Omelette aux restes du frigo', '{"version": 1, "obligatoires": [["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit", "fromage rape", "lardons"]]}'),
(1569, 'Soupe de fonds de frigo', '{"version": 1, "obligatoires": [["carotte"], ["pomme de terre"], ["poireau", "courgette", "potiron"]]}'),
(1570, 'Riz sauté aux restes', '{"version": 1, "obligatoires": [["riz"], ["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1571, 'Croque aux restes', '{"version": 1, "obligatoires": [["pain mie"], ["fromage rape", "comte", "mozzarella"], ["jambon cuit", "poulet"]]}'),
(1573, 'Velouté de légumes oubliés', '{"version": 1, "obligatoires": [["carotte"], ["pomme de terre"], ["poireau", "courgette", "potiron"]]}'),
(1574, 'Bowl de restes', '{"version": 1, "obligatoires": [["riz"], ["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1576, 'Salade de pâtes aux restes', '{"version": 1, "obligatoires": [["pate"], ["mayonnaise"], ["tomate", "concombre", "mais"], ["thon", "jambon cuit"]]}'),
(1578, 'Yaourt aux fruits à finir', '{"version": 1, "obligatoires": [["yaourt nature"], ["fruit frais"]]}'),
(1579, 'Oeufs brouillés aux restes', '{"version": 1, "obligatoires": [["oeuf"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes", "jambon cuit", "fromage rape", "lardons"]]}'),
(1580, 'Poêlée du frigo', '{"version": 1, "obligatoires": [["pomme de terre"], ["poelee legumes"]]}'),
(1581, 'Gratin de légumes à finir', '{"version": 1, "obligatoires": [["poelee legumes"], ["creme"], ["fromage rape", "comte", "mozzarella"]]}'),
(1582, 'Chili de restes', '{"version": 1, "obligatoires": [["haricot rouge"], ["tomate", "coulis tomate"], ["oignon"], ["boeuf hache", "poivron"], ["cumin"]]}'),
(1583, 'Tartines garnies des restes', '{"version": 1, "obligatoires": [["pain", "pain mie"], ["jambon cuit", "thon", "fromage chevre", "mozzarella"], ["tomate", "concombre", "salade"]]}'),
(1587, 'Poêlée de pommes de terre aux restes', '{"version": 1, "obligatoires": [["pomme de terre"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1588, 'Gratin de riz aux restes', '{"version": 1, "obligatoires": [["riz"], ["fromage rape", "comte", "mozzarella"], ["creme", "bechamel"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1591, 'Tortilla aux restes de légumes', '{"version": 1, "obligatoires": [["oeuf"], ["pomme de terre"], ["carotte", "courgette", "poivron", "brocoli", "champignon", "epinard", "poireau", "haricot vert", "poelee legumes"]]}'),
(1658, 'Galette de sarrasin complète', '{"version": 1, "obligatoires": [["galette sarrasin"], ["oeuf"], ["jambon cuit"], ["fromage rape", "comte", "mozzarella"]]}')
) AS v(id, nom, ingredients) WHERE r.id = v.id AND r.nom = v.nom AND r.ingredients_precis IS NULL;
COMMIT;
SELECT COUNT(*) AS recettes_corrigees FROM public.recettes_chef_v2 WHERE ingredients_precis IS NOT NULL;
SELECT id, nom FROM public.recettes_chef_v2 WHERE ingredients_precis IS NULL ORDER BY id;
