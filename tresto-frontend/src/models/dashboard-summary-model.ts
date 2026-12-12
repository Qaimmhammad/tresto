
export type MostOrderedItem = { 
    id: string ,
    name: string, 
    ordersCount: number
}

export type SalesPeriod = {
    /** Total of the period's orders, in dinars, without rejected or cancelled orders. */
    revenue: number,
    orders: number,
}

/** Only sent to the restaurant admin. */
export type DashboardSales = {
    today: SalesPeriod,
    week: SalesPeriod,
    month: SalesPeriod,
    averageOrderValue: number,
}

type DashboardSummary = { 
    sales: DashboardSales | null,
    mealsCount: number,
    ordersCount: number,
    tablesCount: number, 
    branchesCount: number, 
    employeesCount: number,
    ordersTodayCount: number,
    mostOrderedItems: MostOrderedItem[]
}


export default DashboardSummary ;