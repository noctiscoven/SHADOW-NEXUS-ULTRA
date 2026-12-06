
"use strict";

const QUESTIONS = [
    "What is the biggest secret you have ever kept?",
    "Who was your first crush?",
    "What is the most embarrassing thing you have done?",
    "Have you ever lied to your best friend?",
    "What is something you have never told anyone?",
    "Who in this group knows you the best?",
    "What is your biggest fear?",
    "Have you ever had a crush on someone in this group?",
    "What is the biggest lie you have ever told?",
    "What is one thing you regret doing?",
    "Have you ever secretly read someone's messages?",
    "What is your most awkward memory?",
    "Who was the last person you searched for online?",
    "What is something childish you still do?",
    "Have you ever blamed someone else for your mistake?",
    "What is your most unusual habit?",
    "What is one thing you would change about yourself?",
    "Have you ever pretended to like a gift?",
    "What is the strangest dream you have had?",
    "Who would you call first in an emergency?"
];

module.exports = {
    name: "truth",
    aliases: [],
    category: "fun",
    desc: "Get a random truth question",
    usage: "truth",

    execute: async (sock, msg, args, extra) => {
        try {
            const question =
                QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];

            await extra.reply(`🤔 *TRUTH QUESTION*\n\n${question}`);
        } catch (error) {
            console.error("Truth Error:", error);
            await extra.reply("Unable to generate a truth question.");
        }
    }
};
