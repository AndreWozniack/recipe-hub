import { Document, Image, Link, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { PdfRecipe } from "@/lib/pdf/content";
import { PdfOptions } from "@/lib/pdf/options";
import { fitsOnePage, splitColumns } from "@/lib/pdf/layout";
import { groupBySection } from "@/lib/sections";

const ACCENT = "#c2551f";
const INK = "#2b2420";
const MUTED = "#7a6e66";

const styles = StyleSheet.create({
  page: { paddingTop: 48, paddingBottom: 56, paddingHorizontal: 52, fontFamily: "Helvetica", color: INK },
  cover: { justifyContent: "center", alignItems: "center", padding: 60 },
  coverTitle: { fontFamily: "Times-Bold", fontSize: 40, textAlign: "center" },
  rule: { width: 80, height: 2, backgroundColor: ACCENT, marginVertical: 18 },
  coverInfo: { fontSize: 12, color: MUTED },
  heading: { fontFamily: "Times-Bold", fontSize: 24, marginBottom: 14 },
  indexRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: "#e5ddd6" },
  indexLink: { color: INK, textDecoration: "none", flex: 1, paddingRight: 12 },
  title: { fontFamily: "Times-Bold", fontSize: 28, lineHeight: 1.2 },
  description: { fontFamily: "Times-Italic", color: MUTED, marginTop: 6, lineHeight: 1.4 },
  meta: { color: ACCENT, marginTop: 8 },
  photo: { width: "100%", height: 220, objectFit: "cover", borderRadius: 6, marginTop: 14 },
  section: { fontFamily: "Times-Bold", fontSize: 16, color: ACCENT, marginTop: 20, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: ACCENT, paddingBottom: 3 },
  division: { fontFamily: "Times-Bold", marginBottom: 6, borderLeftWidth: 3, borderLeftColor: ACCENT, paddingLeft: 7, paddingTop: 1 },
  divisionGroup: { marginBottom: 10 },
  ingredients: { flexDirection: "row", flexWrap: "wrap" },
  columns: { flexDirection: "row" },
  column: { width: "50%" },
  ingredient: { width: "50%", flexDirection: "row", paddingVertical: 2, paddingRight: 10 },
  bullet: { width: 12, color: ACCENT },
  step: { flexDirection: "row", marginBottom: 8 },
  stepNumber: { width: 22, fontFamily: "Times-Bold", color: ACCENT },
  grow: { flex: 1, lineHeight: 1.45 },
  notes: { lineHeight: 1.45 },
  footer: { position: "absolute", bottom: 24, left: 52, right: 52, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: MUTED },
});

type Pages = Record<string, number>;

interface Props {
  recipes: PdfRecipe[];
  title: string;
  options: PdfOptions;
  pages: Pages;
  onPage: (id: string, page: number) => void;
}

function Footer({ title }: { title: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>{title}</Text>
      <Text render={({ pageNumber }) => `${pageNumber}`} />
    </View>
  );
}

interface BlockProps {
  recipe: PdfRecipe;
  fontSize: number;
}

/**
 * Cada divisão fica inteira na mesma página quando cabe; o título da seção
 * e o nome da divisão nunca ficam sozinhos no fim da página.
 */
function Ingredients({ recipe, fontSize }: BlockProps) {
  // O react-pdf calcula a entrelinha com o tamanho do próprio texto, não o herdado.
  const body = [styles.grow, { fontSize }];
  const title = <Text style={styles.section}>Ingredientes</Text>;
  const groups = groupBySection(recipe.ingredients, (_, i) => recipe.ingredientSections[i]);

  return (
    <View>
      {groups.map((group, position) => {
        const inColumn = group.section !== "" && fitsOnePage(group.items.map((x) => x.item), fontSize, 2);
        const cells = group.items.map(({ item, index }) => (
          <View key={index} style={inColumn ? [styles.ingredient, { width: "100%" }] : styles.ingredient} wrap={false}>
            <Text style={styles.bullet}>•</Text>
            <Text style={body}>{item}</Text>
          </View>
        ));
        const heading = (
          <>
            {position === 0 && title}
            {group.section !== "" && <Text style={styles.division}>{group.section}</Text>}
          </>
        );

        if (inColumn) {
          return (
            <View key={group.items[0].index} style={styles.divisionGroup} wrap={false}>
              {heading}
              <View style={styles.columns}>
                {splitColumns(cells).map((column, i) => (
                  <View key={i} style={styles.column}>
                    {column.map((cell) => (
                      <View key={cell.key} style={styles.ingredients}>
                        {cell}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </View>
          );
        }
        return (
          <View key={group.items[0].index} style={styles.divisionGroup}>
            <View wrap={false}>
              {heading}
              <View style={styles.ingredients}>{cells.slice(0, 2)}</View>
            </View>
            <View style={styles.ingredients}>{cells.slice(2)}</View>
          </View>
        );
      })}
    </View>
  );
}

function Method({ recipe, fontSize }: BlockProps) {
  const body = [styles.grow, { fontSize }];
  const groups = groupBySection(recipe.steps, (_, i) => recipe.stepSections[i]);

  return (
    <View>
      {groups.map((group, position) => {
        const rows = group.items.map(({ item, index }) => (
          <View key={index} style={styles.step} wrap={false}>
            <Text style={styles.stepNumber}>{index + 1}.</Text>
            <Text style={body}>{item}</Text>
          </View>
        ));
        const heading = (
          <>
            {position === 0 && <Text style={styles.section}>Modo de preparo</Text>}
            {group.section !== "" && <Text style={styles.division}>{group.section}</Text>}
          </>
        );
        const whole = group.section !== "" && fitsOnePage(group.items.map((x) => x.item), fontSize, 1);

        return (
          <View key={group.items[0].index} style={styles.divisionGroup} wrap={!whole}>
            <View wrap={false}>
              {heading}
              {rows[0]}
            </View>
            {rows.slice(1)}
          </View>
        );
      })}
    </View>
  );
}

function RecipeBookDocument({ recipes, title, options, pages, onPage }: Props) {
  const withCover = options.cover && recipes.length > 1;
  const fontSize = options.largeText ? 13 : 11;
  const page = [styles.page, { fontSize }];

  return (
    <Document title={title}>
      {withCover && (
        <Page size="A4" style={styles.cover}>
          <Text style={styles.coverTitle}>{title}</Text>
          <View style={styles.rule} />
          <Text style={styles.coverInfo}>
            {recipes.length} receitas • {new Date().toLocaleDateString("pt-BR")}
          </Text>
        </Page>
      )}

      {withCover && (
        <Page size="A4" style={page}>
          <Text style={styles.heading}>Índice</Text>
          {recipes.map((recipe) => (
            <View key={recipe.id} style={styles.indexRow} wrap={false}>
              <Link src={`#${recipe.id}`} style={styles.indexLink}>
                {recipe.title}
              </Link>
              <Text>{pages[recipe.id] ?? " "}</Text>
            </View>
          ))}
          <Footer title={title} />
        </Page>
      )}

      {recipes.map((recipe) => (
        <Page key={recipe.id} size="A4" style={page} id={recipe.id}>
          {/* Anota em que página a receita começa, para o índice. */}
          <Text render={({ pageNumber }) => (pageNumber && onPage(recipe.id, pageNumber), "")} />
          <Text style={styles.title}>{recipe.title}</Text>
          {recipe.description && <Text style={[styles.description, { fontSize }]}>{recipe.description}</Text>}
          {recipe.meta !== "" && <Text style={styles.meta}>{recipe.meta}</Text>}
          {recipe.image && <Image src={recipe.image} style={styles.photo} />}

          {recipe.ingredients.length > 0 && <Ingredients recipe={recipe} fontSize={fontSize} />}
          {recipe.steps.length > 0 && <Method recipe={recipe} fontSize={fontSize} />}

          {recipe.notes && (
            <View>
              <Text style={styles.section} minPresenceAhead={40}>Minhas notas</Text>
              <Text style={[styles.notes, { fontSize }]}>{recipe.notes}</Text>
            </View>
          )}
          {recipe.tags.length > 0 && <Text style={styles.meta}>{recipe.tags.join("  •  ")}</Text>}

          <Footer title={title} />
        </Page>
      ))}
    </Document>
  );
}

/** Desenha duas vezes quando há índice: a primeira só descobre as páginas. */
export async function renderRecipeBook(recipes: PdfRecipe[], title: string, options: PdfOptions) {
  const pages: Pages = {};
  const onPage = (id: string, page: number) => {
    pages[id] ??= page;
  };
  const draw = (known: Pages) =>
    pdf(<RecipeBookDocument recipes={recipes} title={title} options={options} pages={known} onPage={onPage} />).toBlob();

  let blob = await draw({});
  if (options.cover && recipes.length > 1) blob = await draw({ ...pages });
  return { blob, pages };
}
