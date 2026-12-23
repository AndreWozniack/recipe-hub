// Teste das regras de docs/database.rules.json no emulador do Realtime Database.
// Uso: firebase emulators:start --only database (porta 9000, rules = este JSON) e depois: node docs/books-rules.test.mjs
// Requer: npm i -D @firebase/rules-unit-testing
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import fs from "fs";
const env = await initializeTestEnvironment({
  projectId: "demo-test",
  database: { host: "127.0.0.1", port: 9000, rules: JSON.stringify({ rules: JSON.parse(fs.readFileSync(new URL("./database.rules.json", import.meta.url), "utf8")).rules }) },
});
await env.clearDatabase();
let pass = 0, fail = 0;
const t = async (name, p) => { try { await p; pass++; console.log("ok  ", name); } catch (e) { fail++; console.log("FAIL", name, String(e.message).slice(0, 90)); } };
const db = (u) => env.authenticatedContext(u).database();
const B = "book1";
const owner = db("owner");

await t("dono cria info", assertSucceeds(owner.ref(`books/${B}/info`).set({ name: "Família", ownerId: "owner", createdAt: "x" })));
await t("estranho NÃO cria info de livro existente", assertFails(db("eve").ref(`books/${B}/info`).set({ name: "x", ownerId: "eve" })));
await t("dono cria membro owner", assertSucceeds(owner.ref(`books/${B}/members/owner`).set({ role: "owner", joinedAt: "x" })));
await t("estranho NÃO se faz owner", assertFails(db("eve").ref(`books/${B}/members/eve`).set({ role: "owner", joinedAt: "x" })));
await t("estranho NÃO lê o livro", assertFails(db("eve").ref(`books/${B}`).get()));
await t("dono cria convite editor", assertSucceeds(owner.ref(`invites/c1`).set({ bookId: B, bookName: "Família", role: "editor", expiresAt: Date.now() + 1e6, createdBy: "owner" })));
await t("estranho NÃO cria convite", assertFails(db("eve").ref(`invites/c2`).set({ bookId: B, bookName: "x", role: "editor", expiresAt: Date.now() + 1e6, createdBy: "eve" })));
await t("convite com papel owner é rejeitado", assertFails(owner.ref(`invites/c3`).set({ bookId: B, bookName: "x", role: "owner", expiresAt: Date.now() + 1e6, createdBy: "owner" })));
await t("logado lê convite", assertSucceeds(db("ana").ref("invites/c1").get()));
await t("ana entra como editor com convite", assertSucceeds(db("ana").ref(`books/${B}/members/ana`).set({ role: "editor", joinedAt: "x", inviteCode: "c1" })));
await t("bob NÃO entra como owner usando convite editor", assertFails(db("bob").ref(`books/${B}/members/bob`).set({ role: "owner", joinedAt: "x", inviteCode: "c1" })));
await t("bob NÃO entra sem convite", assertFails(db("bob").ref(`books/${B}/members/bob`).set({ role: "editor", joinedAt: "x" })));
await t("convite expirado não vale", (async () => {
  await owner.ref(`invites/old`).set({ bookId: B, bookName: "x", role: "viewer", expiresAt: Date.now() - 1000, createdBy: "owner" });
  await assertFails(db("zed").ref(`books/${B}/members/zed`).set({ role: "viewer", joinedAt: "x", inviteCode: "old" }));
})());
await t("leitor entra com convite viewer", (async () => {
  await owner.ref(`invites/v1`).set({ bookId: B, bookName: "x", role: "viewer", expiresAt: Date.now() + 1e6, createdBy: "owner" });
  await assertSucceeds(db("lia").ref(`books/${B}/members/lia`).set({ role: "viewer", joinedAt: "x", inviteCode: "v1" }));
})());
await t("editor adiciona receita", assertSucceeds(db("ana").ref(`books/${B}/recipes/r1`).set({ title: "Bolo", addedBy: "ana" })));
await t("editor edita receita de outro (dono)", assertSucceeds(owner.ref(`books/${B}/recipes/r1/title`).set("Bolo 2")));
await t("editor edita receita criada por outro", assertSucceeds(db("ana").ref(`books/${B}/recipes/r1/title`).set("Bolo 3")));
await t("leitor lê receitas", assertSucceeds(db("lia").ref(`books/${B}/recipes`).get()));
await t("leitor NÃO escreve receita", assertFails(db("lia").ref(`books/${B}/recipes/r2`).set({ title: "x" })));
await t("leitor NÃO remove receita", assertFails(db("lia").ref(`books/${B}/recipes/r1`).remove()));
await t("editor remove receita", assertSucceeds(db("ana").ref(`books/${B}/recipes/r1`).remove()));
await t("editor NÃO promove a si mesmo", assertFails(db("ana").ref(`books/${B}/members/ana/role`).set("owner")));
await t("editor NÃO cria convite", assertFails(db("ana").ref(`invites/c9`).set({ bookId: B, bookName: "x", role: "editor", expiresAt: Date.now() + 1e6, createdBy: "ana" })));
await t("editor NÃO remove outro membro", assertFails(db("ana").ref(`books/${B}/members/lia`).remove()));
await t("dono muda papel", assertSucceeds(owner.ref(`books/${B}/members/lia/role`).set("editor")));
await t("dono remove membro", assertSucceeds(owner.ref(`books/${B}/members/lia`).remove()));
await t("ex-membro NÃO lê mais", assertFails(db("lia").ref(`books/${B}/recipes`).get()));
await t("membro sai sozinho", assertSucceeds(db("ana").ref(`books/${B}/members/ana`).remove()));
await t("dono NÃO sai (órfão)", assertFails(owner.ref(`books/${B}/members/owner`).remove()));
await t("editor NÃO renomeia livro", (async () => {
  await owner.ref(`invites/e2`).set({ bookId: B, bookName: "x", role: "editor", expiresAt: Date.now() + 1e6, createdBy: "owner" });
  await db("ana").ref(`books/${B}/members/ana`).set({ role: "editor", joinedAt: "x", inviteCode: "e2" });
  await assertFails(db("ana").ref(`books/${B}/info/name`).set("hack"));
})());
await t("userBooks: só o próprio", assertFails(db("eve").ref("userBooks/ana/x").set(true)));
await t("userBooks: próprio ok", assertSucceeds(db("ana").ref("userBooks/ana/x").set(true)));
// lista, comentários, histórico e convites
await owner.ref(`invites/f1`).set({ bookId: B, bookName: "x", role: "viewer", expiresAt: Date.now() + 1e6, createdBy: "owner" });
await db("vera").ref(`books/${B}/members/vera`).set({ role: "viewer", joinedAt: "x", inviteCode: "f1" });
const item = { text: "arroz", done: false, uid: "ana", name: "Ana" };
await t("editor adiciona item na lista", assertSucceeds(db("ana").ref(`books/${B}/shopping/i1`).set(item)));
await t("editor marca item", assertSucceeds(db("ana").ref(`books/${B}/shopping/i1/done`).set(true)));
await t("leitor NÃO mexe na lista", assertFails(db("vera").ref(`books/${B}/shopping/i1/done`).set(false)));
await t("estranho NÃO escreve na lista", assertFails(db("eve").ref(`books/${B}/shopping/i2`).set(item)));
const note = (uid) => ({ text: "oi", uid, name: uid, createdAt: 1 });
await t("leitor comenta", assertSucceeds(db("vera").ref(`books/${B}/comments/r1/c1`).set(note("vera"))));
await t("ninguém comenta em nome de outro", assertFails(db("vera").ref(`books/${B}/comments/r1/c2`).set(note("ana"))));
await t("editor NÃO apaga comentário alheio", assertFails(db("ana").ref(`books/${B}/comments/r1/c1`).remove()));
await t("dono NÃO edita comentário alheio", assertFails(owner.ref(`books/${B}/comments/r1/c1/text`).set("x")));
await t("dono apaga comentário", assertSucceeds(owner.ref(`books/${B}/comments/r1/c1`).remove()));
await t("estranho NÃO comenta", assertFails(db("eve").ref(`books/${B}/comments/r1/c3`).set(note("eve"))));
const revision = { data: { title: "Bolo" }, uid: "ana", name: "Ana", savedAt: 1 };
await t("editor grava histórico", assertSucceeds(db("ana").ref(`books/${B}/history/r1/h1`).set(revision)));
await t("histórico não é reescrito", assertFails(db("ana").ref(`books/${B}/history/r1/h1`).set(revision)));
await t("editor NÃO apaga histórico", assertFails(db("ana").ref(`books/${B}/history/r1/h1`).remove()));
await t("leitor NÃO grava histórico", assertFails(db("vera").ref(`books/${B}/history/r1/h2`).set({ ...revision, uid: "vera" })));
await t("dono indexa convite", assertSucceeds(owner.ref(`books/${B}/invites/f1`).set({ role: "viewer", expiresAt: 1 })));
await t("editor NÃO mexe nos convites", assertFails(db("ana").ref(`books/${B}/invites/f1`).remove()));
await t("dono cancela convite", assertSucceeds(owner.ref(`invites/f1`).remove()));
await t("convite cancelado não vale", assertFails(db("zed").ref(`books/${B}/members/zed`).set({ role: "viewer", joinedAt: "x", inviteCode: "f1" })));

await t("dono exclui livro", assertSucceeds(owner.ref(`books/${B}`).remove()));
await t("entrar em livro excluído via convite antigo falha", assertFails(db("zed").ref(`books/${B}/members/zed`).set({ role: "viewer", joinedAt: "x", inviteCode: "v1" })));
// fotos das receitas
const photo = "data:image/jpeg;base64,AAAA";
const anon = env.unauthenticatedContext().database();
await t("dono da foto grava", assertSucceeds(db("ana").ref("recipeImages/ana/p1").set(photo)));
await t("qualquer um com o endereço vê a foto", assertSucceeds(anon.ref("recipeImages/ana/p1").get()));
await t("ninguém lista as fotos de alguém", assertFails(db("eve").ref("recipeImages/ana").get()));
await t("outro usuário NÃO sobrescreve", assertFails(db("eve").ref("recipeImages/ana/p1").set(photo)));
await t("foto grande demais é recusada", assertFails(db("ana").ref("recipeImages/ana/p2").set(photo + "A".repeat(400000))));
await t("conteúdo que não é JPEG é recusado", assertFails(db("ana").ref("recipeImages/ana/p3").set("<script>")));
await t("objeto no lugar da foto é recusado", assertFails(db("ana").ref("recipeImages/ana/p4/x").set(photo)));
await t("dono da foto apaga", assertSucceeds(db("ana").ref("recipeImages/ana/p1").remove()));

// dados pessoais e receitas compartilhadas
await t("dono grava os próprios dados", assertSucceeds(db("ana").ref("users/ana/recipes/1").set({ title: "Bolo" })));
await t("dono grava plano e despensa", assertSucceeds(Promise.all([db("ana").ref("users/ana/mealPlan/seg").set("1"), db("ana").ref("users/ana/pantry/a").set({ name: "sal" })])));
await t("outro NÃO lê dados alheios", assertFails(db("eve").ref("users/ana").get()));
await t("outro NÃO escreve em dados alheios", assertFails(db("eve").ref("users/ana/recipes/1").remove()));
await t("ninguém lista todos os usuários", assertFails(db("eve").ref("users").get()));
await t("ninguém apaga a base", assertFails(db("eve").ref("/").remove()));
const shared = { authorId: "ana", recipe: { title: "Bolo" }, createdAt: "x" };
await t("autor compartilha", assertSucceeds(db("ana").ref("sharedRecipes/s1").set(shared)));
await t("visitante sem login abre o link", assertSucceeds(anon.ref("sharedRecipes/s1").get()));
await t("ninguém lista os compartilhamentos", assertFails(anon.ref("sharedRecipes").get()));
await t("NÃO compartilha em nome de outro", assertFails(db("eve").ref("sharedRecipes/s2").set(shared)));
await t("outro NÃO sobrescreve link", assertFails(db("eve").ref("sharedRecipes/s1").set({ ...shared, authorId: "eve" })));
await t("visitante NÃO escreve", assertFails(anon.ref("sharedRecipes/s3").set(shared)));

console.log(`\n${pass} ok, ${fail} falhas`);
await env.cleanup();
