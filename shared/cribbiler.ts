/** Durable wall additions; calendar, tasks, integrations and accounts keep their existing owners. */
export type InkColor = 'black' | 'blue' | 'green' | 'red' | 'purple' | 'orange';
export type InkStroke = { color: InkColor; points: [number, number][] };
export type HouseholdMessage = { id: string; text: string; strokes: InkStroke[]; created_at: string };
export type ShoppingList = { id: string; name: string; created_at: string };
export type ShoppingItem = { id: string; list_id: string; name: string; done: boolean; created_at: string };
export type DisplayPerson = {
  user_id: string;
  display_name?: string;
  initial: string;
  photo: string | null;
  sort: number;
};
export type HouseholdSettings = { profiles: DisplayPerson[]; quick: Record<string, string[]> };
export type HouseholdState = HouseholdSettings & {
  lists: ShoppingList[];
  items: ShoppingItem[];
  messages: HouseholdMessage[];
  people: { id: string; name: string; parent: boolean }[];
};
