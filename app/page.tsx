import { fetchCardPage } from "./lib/tcgdex/fetchCardPage";
import CardGrid from "./components/CardGrid";

const Home = async () => {
  const { cards, hasMore } = await fetchCardPage(1);

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-6">Browse Cards</h1>
      <CardGrid initialCards={cards} initialHasMore={hasMore} />
    </main>
  );
};

export default Home;
