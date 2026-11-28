"use client";

import { useEffect, type Dispatch, type SetStateAction } from "react";
import { echo } from "@/helpers/echo";
import { playBeep } from "@/helpers/beep-sound";

type LiveOrder = { id: string | number };

/**
 * Subscribes to a private orders channel (see getOrderChannelName) and prepends each new
 * order to the list, with a beep. Leaves the channel on unmount or when the channel changes.
 */
export function useLiveOrders<T extends LiveOrder>(
    channelName: string | undefined,
    setOrders: Dispatch<SetStateAction<T[]>>
) {
    useEffect(() => {
        if (!channelName || !echo) return;

        const channel = echo.private(channelName);

        // OrderCreated::broadcastWith() sends the order fields at the top level.
        channel.listen(".order.created", (newOrder: T) => {
            if (!newOrder?.id) return;

            playBeep();

            setOrders((previousOrders) => {
                const alreadyExists = previousOrders.some(
                    (order) => String(order.id) === String(newOrder.id)
                );

                return alreadyExists ? previousOrders : [newOrder, ...previousOrders];
            });
        });

        channel.error((error: unknown) => {
            console.error(`Live orders: could not subscribe to ${channelName}`, error);
        });

        return () => {
            echo?.leave(channelName);
        };
    }, [channelName, setOrders]);
}
