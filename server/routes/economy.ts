import { Router } from "express";
import admin from "firebase-admin";
import { db } from "../firebaseAdmin";
import { authenticate, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

router.post("/transfer", authenticate, async (req: AuthenticatedRequest, res) => {

    
    console.log("UID:", req.uid);
    console.log("BODY:", req.body);
 
    const { toUserId, amount } = req.body;
    const fromUserId = req.uid!;

    console.log({
        fromUserId,
        toUserId,
        amount
    });

    if (!Number.isInteger(amount) || amount <= 0) {
        return res.status(400).json({
            error: "Valor inválido"
        });
    }

    if (fromUserId === toUserId) {
        return res.status(400).json({
            error: "Não pode transferir para si mesmo"
        });
    }

    try {
        await db.runTransaction(async (transaction) => {
            const senderRef =
                db.collection("users").doc(fromUserId);

            const receiverRef =
                db.collection("users").doc(toUserId);

            const sender =
                await transaction.get(senderRef);

            const receiver =
                await transaction.get(receiverRef);

            if (!sender.exists || !receiver.exists) {
                throw new Error("Usuário não encontrado");
            }

            const senderBalance =
                sender.data()?.dracmas ?? 0;

            if (senderBalance < amount) {
                throw new Error("Saldo insuficiente");
            }

            transaction.update(senderRef, {
                dracmas: admin.firestore.FieldValue.increment(-amount)
            });

            transaction.update(receiverRef, {
                dracmas: admin.firestore.FieldValue.increment(amount)
            });

            transaction.update(
                db.collection("public_users").doc(fromUserId),
                {
                    dracmas: admin.firestore.FieldValue.increment(-amount)
                }
            );

            transaction.update(
                db.collection("public_users").doc(toUserId),
                {
                    dracmas: admin.firestore.FieldValue.increment(amount)
                }
            );

            transaction.create(
                db.collection("transactions").doc(),
                {
                    fromId: fromUserId,
                    toId: toUserId,
                    amount,
                    timestamp: admin.firestore.FieldValue.serverTimestamp(),
                    type: "transfer"
                }
            );
        });

        res.json({
            success: true
        });

    } catch (err: any) {
        res.status(400).json({
            error: err.message
        });
    }
});


router.post("/purchase",authenticate, async (req: AuthenticatedRequest, res) => {

    const { itemId, price } = req.body;;
    const userId = req.uid!;
    try {
        await db.runTransaction(async (transaction) => {
            const userRef =
                db.collection("users").doc(userId);

            const publicUserRef =
                db.collection("public_users").doc(userId);

            const userDoc =
                await transaction.get(userRef);

            if (!userDoc.exists) {
                throw new Error("Usuário não encontrado");
            }
            
            const balance =
                userDoc.data()?.dracmas ?? 0;

            if (balance < price) {
                throw new Error("Saldo insuficiente");
            }

            transaction.update(userRef, {
                dracmas: admin.firestore.FieldValue.increment(-price)
            });

            transaction.update(publicUserRef, {
                dracmas: admin.firestore.FieldValue.increment(-price)
            });

            transaction.create(
                db.collection("transactions").doc(),
                {
                    type: "purchase",
                    fromId: userId,
                    toId: "system_marketplace",
                    amount: price,
                    itemId,
                    timestamp:
                        admin.firestore.FieldValue.serverTimestamp()
                }
            );
        });

        res.json({ success: true });

    } catch (err: any) {
        res.status(400).json({
            error: err.message
        });
    }
});

router.post("/monthly-fee",   authenticate, async (req: AuthenticatedRequest, res) => {
    const userId = req.uid!;

    try {
        await db.runTransaction(async (transaction) => {

            const userRef =
                db.collection("users").doc(userId);

            const publicUserRef =
                db.collection("public_users").doc(userId);

            const userDoc =
                await transaction.get(userRef);

            if (!userDoc.exists) {
                throw new Error("Usuário não encontrado");
            }

            const currentMonth =
                new Date().toISOString().slice(0, 7);

            const data = userDoc.data();

            if (
                data?.lastMonthlyFee === currentMonth
            ) {
                return;
            }

            const balance =
                data?.dracmas ?? 0;

            const fee =
                Math.min(balance, 10);

            transaction.update(userRef, {
                dracmas:
                    admin.firestore.FieldValue.increment(-fee),
                lastMonthlyFee: currentMonth
            });

            transaction.update(publicUserRef, {
                dracmas:
                    admin.firestore.FieldValue.increment(-fee)
            });

            transaction.create(
                db.collection("transactions").doc(),
                {
                    type: "maintenance_fee",
                    fromId: userId,
                    toId: "system_guild",
                    amount: fee,
                    timestamp:
                        admin.firestore.FieldValue.serverTimestamp()
                }
            );
        });

        res.json({
            success: true
        });

    } catch (err: any) {
        res.status(400).json({
            error: err.message
        });
    }
});

export default router;
