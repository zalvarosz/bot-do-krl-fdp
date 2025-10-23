import TelegramBot from "node-telegram-bot-api";
import fetch from "node-fetch";
import fs from "fs";

// ===============================
// 🔧 CONFIGURAÇÕES
// ===============================
const BOT_TOKEN = "8407144229:AAHLfz65QXqiectAmdrgWQd9DQfSVBKMTXk"; // token do seu bot Telegram
const PUBLIC_KEY = "contato-ltdafa_ews80ickejgmy5h4"; // sua x-public-key
const SECRET_KEY = "5hzu6tgjp28bqzexq4wl20vqe0bkc953wxatudk4mkuvz7wngvespy97scantd2p"; // sua x-secret-key
const VALOR = 39.90; // valor do produto

// ===============================
// 🤖 INICIALIZAÇÃO
// ===============================
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// ===============================
// 🛒 OFERTA PRINCIPAL
// ===============================
const mensagemOferta = `
🔥 *MÉTODO FA EXCLUSIVO* 🔥

Aprenda o passo a passo para gerar renda automática com IA e Telegram 💻  
💸 *Valor: R$${VALOR.toFixed(2)}*  

Clique abaixo para gerar seu pagamento e liberar o acesso 👇
`;

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, mensagemOferta, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [{ text: "💳 Comprar Agora", callback_data: "gerar_pix" }],
      ],
    },
  });
});

// ===============================
// 💰 GERAÇÃO PIX DUSTPAY
// ===============================
bot.on("callback_query", async (query) => {
  const chatId = query.message.chat.id;

  if (query.data === "gerar_pix") {
    bot.answerCallbackQuery(query.id, { text: "Gerando pagamento..." });

    const identifier = "trx_" + Math.random().toString(36).substring(2, 10);

    try {
      const response = await fetch("https://app.dustpay.com.br/api/v1/gateway/pix/receive", {
        method: "POST",
        headers: {
          "x-public-key": PUBLIC_KEY,
          "x-secret-key": SECRET_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          identifier,
          amount: VALOR,
          client: {
            name: "Cliente Telegram",
            email: "cliente@example.com",
            phone: "(11) 99999-9999",
            document: "123.456.789-00"
          },
          products: [
            {
              id: "metodo-fa",
              name: "Método FA - Acesso Digital",
              quantity: 1,
              price: VALOR
            }
          ],
          dueDate: "2025-10-24",
          metadata: { origem: "telegram-bot" }
        }),
      });

      const data = await response.json();
      console.log("🔵 Resposta DustPay:", data);

      if (data?.pix?.image && data?.pix?.code) {
        // ✅ PIX gerado com sucesso
        const qrUrl = data.pix.image;
        const copiaCola = data.pix.code;
        const transacao = data.transactionId || identifier;

        // baixa imagem do QR temporariamente
        const qrResponse = await fetch(qrUrl);
        const arrayBuffer = await qrResponse.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const qrPath = `qrcode_${chatId}.png`;
        fs.writeFileSync(qrPath, buffer);

        // envia mensagem formatada
        await bot.sendPhoto(chatId, qrPath, {
          caption: `
✅ *Sua transação foi criada!*

💬 *Código copia e cola:*
\`${copiaCola}\`

💡 Dica: para copiar o código basta clicar em cima dele 😉

💰 *Valor:* R$${VALOR.toFixed(2)}
🆔 *ID da transação:* ${transacao}
⏰ *A transação expira em 30 minutos!*

❌ Caso você realize o pagamento e não receba seu acesso em até 10 minutos, chame o suporte.`,
          parse_mode: "Markdown"
        });

        fs.unlinkSync(qrPath);
      } else {
        console.error("❌ Erro na resposta DustPay:", data);
        bot.sendMessage(chatId, "⚠️ Erro ao gerar Pix. Verifique as chaves e o IP autorizado na DustPay.");
      }
    } catch (err) {
      console.error("🚨 Erro:", err);
      bot.sendMessage(chatId, "⚠️ Ocorreu um erro interno ao gerar o Pix. Tente novamente.");
    }
  }
});
