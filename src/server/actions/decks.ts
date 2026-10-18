//file này chứa các hàm xử lý dữ liệu liên quan đến bộ thẻ (deck) trong ứng dụng học tiếng Trung. Nó sử dụng cơ sở dữ liệu Drizzle-ORM để thực hiện các thao tác CRUD (Create, Read, Update, Delete) trên bảng decks và deckCards. Các hàm này được sử dụng trong các component React để tạo, lấy danh sách, và xóa bộ thẻ.
"use server";

import { db } from "@/server/db";
import {decks, deckCards, words} from "@/server/db/schema";
import {eq, desc} from "drizzle-orm";
import {revalidatePath} from "next/cache";


// Lấy danh sách các bộ thẻ hệ thống hsk1
export async function getSystemDecks() {
    try{
        const systemDecks = await db
            .select()
            .from(decks)
            .where(eq(decks.isSystem, true))
            .limit(5); // Giới hạn kết quả trả về là 5 bản ghi

        return systemDecks[0] || null; // Trả về bản ghi đầu tiên hoặc null nếu không có
    } catch (error) {
        console.error("Lỗi lấy dữ liệu deck hệ thống:", error);
        return null; // Trả về null nếu có lỗi xảy ra   
    }
}
export async function getUserDecks(userId?: string) {  // Thêm tham số userId để lọc theo người dùng, nếu không có userId thì trả về tất cả các bộ thẻ người dùng
    try {
        const userDecks = await db
            .select()
            .from(decks)
            .where(userId ? eq(decks.userId, userId) : eq(decks.isSystem, false))
            .orderBy(desc(decks.createdAt));    
        
        // Lấy số lượng thẻ cho từng bộ thẻ
        const decksWithCount = await Promise.all(
            userDecks.map(async (deck) => {
                const cardCount = await db
                    .select()
                    .from(deckCards)
                    .where(eq(deckCards.deckId, deck.id));
                
                return {
                    ...deck, //sao chép tất cả các thuộc tính của deck vào đối tượng mới là decksWithCount. 
                    cardCount: cardCount.length, // Thêm số lượng thẻ vào đối tượng deck 
                };
            })
        );

        return decksWithCount;
    } catch (error) {
        console.error("Lỗi lấy dữ liệu deck người dùng:", error);
        return []; // Trả về mảng rỗng nếu có lỗi xảy ra   
    }
}

// Thêm một thẻ mới vào bộ thẻ
export async function createDeck(name: string, description?: string) {
    try {
        const trimmedName=name.trim();
        if(trimmedName.length===0){
            return{success:false,error:"Tên bộ thẻ không được để trống"};
        }

        if (trimmedName.length>50){
            return{success:false,error:"Tên bộ thẻ không được vượt quá 50 ký tự"};
        }

        const [newDeck] = await db
            .insert(decks)
            .values({
                name: trimmedName,
                description: description?.trim() || null,
                isSystem: false, // Bộ thẻ do người dùng tạo nên không phải là bộ thẻ hệ thống
                userId: null, // userId sẽ được gán sau khi người dùng đăng nhập và Ở giai đoạn MVP chưa bắt buộc Auth, để null cho Guest
            })
            .returning();

        revalidatePath("/decks"); //thông báo cho Next.js biết rằng dữ liệu đã thay đổi và cần được làm mới. Điều này giúp đảm bảo rằng khi người dùng truy cập lại trang /decks, họ sẽ thấy danh sách bộ thẻ mới nhất, bao gồm cả bộ thẻ vừa được tạo.

        return { success: true, deck: newDeck };
    } catch (error) {
        console.error("Lỗi tạo bộ thẻ:", error);
        return { success: false, error: "Không thể tạo bộ thẻ lúc này" };
    }
}

//Xóa một bộ thẻ
export async function deleteDeck(deckId: string) {
    try {
        // Không cho xóa bộ thẻ hệ thống
        const deck = await db
            .select()
            .from(decks)
            .where(eq(decks.id, deckId))  // Lọc theo id của bộ thẻ
            .limit(1);  // Limit 1 để chỉ lấy một bản ghi duy nhất vì id là duy nhất
        if (deck.length > 0 && deck[0].isSystem) {
            return { success: false, error: "Không thể xóa bộ thẻ hệ thống" };
        }
        if (deck.length === 0 ) {
            return { success: false, error: "Bộ thẻ không tồn tại" };
        }
        await db.delete(decks).where(eq(decks.id, deckId));
        revalidatePath("/decks");
        return { success: true };
        } catch (error) {
            console.error("Lỗi xóa bộ thẻ:", error);
            return { success: false, error: "Không thể xóa bộ thẻ lúc này" };
        }
}

export async function getDeckDetails(deckId: string) {
  try {
    const deck = await db
      .select()
      .from(decks)
      .where(eq(decks.id, deckId))
      .limit(1);
    if (deck.length === 0) return null;
    // Lấy danh sách từ vựng thuộc bộ thẻ này qua bảng liên kết deckCards
    const deckWords = await db
      .select({
        id: words.id,
        hanzi: words.hanzi,
        traditional: words.traditional,
        pinyin: words.pinyin,
        pinyinClean: words.pinyinClean,
        hanviet: words.hanviet,
        meaningVi: words.meaningVi,
        meaningEn: words.meaningEn,
        partsOfSpeech: words.partsOfSpeech,
        hskLevel: words.hskLevel,
        exampleHanzi: words.exampleHanzi,
        examplePinyin: words.examplePinyin,
        exampleVi: words.exampleVi,
      })
      .from(deckCards)
      .innerJoin(words, eq(deckCards.wordId, words.id))
      .where(eq(deckCards.deckId, deckId))
      .orderBy(words.id);
    return {
      deck: deck[0],
      words: deckWords,
    };
  } catch (error) {
    console.error("Lỗi lấy chi tiết bộ thẻ:", error);
    return null;
  }
}
