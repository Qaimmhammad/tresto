import CheckoutPage from './checkout-page'
import { resolveTableAction } from '../resolve-table-action'

type Props = {
    params: Promise<{
        tableUlid: string;
    }>;
};

export default async function Page({ params }: Props) {
    const { tableUlid } = await params;

    // The table number only feeds the context badge; checkout still works without it.
    const tableNumber = await resolveTableAction(tableUlid)
        .then((table) => table.number)
        .catch(() => null);

    return <CheckoutPage tableId={tableUlid} tableNumber={tableNumber} />;
}
