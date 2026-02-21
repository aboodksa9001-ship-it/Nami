require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { Client, GatewayIntentBits } = require('discord.js');
const ytdl = require('ytdl-core');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } = require('@discordjs/voice');

// المتغيرات من .env
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_IMAGE_CHANNEL_ID = process.env.DISCORD_IMAGE_CHANNEL_ID;
const DISCORD_VIDEO_CHANNEL_ID = process.env.DISCORD_VIDEO_CHANNEL_ID;

// بوت ديسكورد
const discordClient = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

discordClient.on('clientReady', () => {
    console.log(`ديسكورد جاهز: ${discordClient.user.tag}`);
});

discordClient.login(DISCORD_TOKEN);

// أوامر تشغيل الموسيقى
discordClient.on('messageCreate', async message => {
    if (message.author.bot) return;

    const args = message.content.split(' ');
    const command = args.shift().toLowerCase();

    // تشغيل الموسيقى من رابط يوتيوب
    if (command === '!play') {
        if (!args[0]) return message.reply('ضع رابط يوتيوب لتشغيل الموسيقى!');
        const url = args[0];

        if (!message.member.voice.channel) return message.reply('ادخل الشات الصوتي أولاً!');

        const connection = joinVoiceChannel({
            channelId: message.member.voice.channel.id,
            guildId: message.guild.id,
            adapterCreator: message.guild.voiceAdapterCreator,
        });

        const stream = ytdl(url, { filter: 'audioonly' });
        const resource = createAudioResource(stream);
        const player = createAudioPlayer();

        player.play(resource);
        connection.subscribe(player);

        player.on(AudioPlayerStatus.Idle, () => {
            connection.destroy();
        });

        message.reply('🔊 تشغيل الموسيقى!');
    }

    // إيقاف الموسيقى
    if (command === '!stop') {
        const connection = discordClient.voice?.connections?.get(message.guild.id);
        if (connection) connection.destroy();
        message.reply('⏹️ تم إيقاف الموسيقى!');
    }
});

// بوت تيليجرام
const telegramBot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

telegramBot.on('message', async (msg) => {
    try {
        // إرسال الصور فقط
        if (msg.photo) {
            const photo = msg.photo[msg.photo.length - 1]; // أعلى جودة
            const fileUrl = await telegramBot.getFileLink(photo.file_id);
            const imageChannel = await discordClient.channels.fetch(DISCORD_IMAGE_CHANNEL_ID);
            if (imageChannel) await imageChannel.send({ files: [fileUrl] });
        }

        // إرسال الفيديوهات فقط
        if (msg.video) {
            const fileUrl = await telegramBot.getFileLink(msg.video.file_id);
            const videoChannel = await discordClient.channels.fetch(DISCORD_VIDEO_CHANNEL_ID);
            if (videoChannel) await videoChannel.send({ files: [fileUrl] });
        }
    } catch (err) {
        console.error('حدث خطأ عند إرسال الملف لديسكورد:', err);
    }
});