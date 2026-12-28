import React from 'react';
import { useApp } from '../context/AppContext';
import { HelpCircle, MessageCircle, Send, Mail, ShieldCheck, ChevronDown } from 'lucide-react';

export const Help: React.FC = () => {
  const { settings } = useApp();

  const faqs = [
    {
      q: 'How do I start earning on AI.PK.DESIGN?',
      a: 'First, deposit funds via JazzCash or Easypaisa. Then, purchase one or more earning plans from the "Buy Plans" page. Once active, go to "Tasks" to complete verified micro-tasks and earn daily rewards.'
    },
    {
      q: 'Can I purchase multiple plans simultaneously?',
      a: 'Yes! AI.PK.DESIGN fully supports multiple active plans simultaneously. Each plan operates independently with its own daily tasks and payout duration.'
    },
    {
      q: 'How long do deposit and withdrawal approvals take?',
      a: 'Deposits submitted with a valid Transaction ID (TID) are verified and approved by our admin team within 15-30 minutes. Withdrawals are processed daily.'
    },
    {
      q: 'How does the 3-level referral commission work?',
      a: 'You earn commission when anyone in your 3-level referral network purchases service plans. Level 1 gives you 10%, Level 2 gives 5%, and Level 3 gives 2% commission!'
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <HelpCircle className="w-4 h-4" /> Customer Support Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">We Are Here to Help You</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Join our official community channels or browse FAQs for instant assistance.
          </p>
        </div>
      </div>

      {/* Support Links Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* WhatsApp Support */}
        <a 
          href={settings.whatsappGroup} 
          target="_blank" 
          rel="noopener noreferrer"
          className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-[#D4AF37] transition flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-110 transition flex-shrink-0">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-500 uppercase">Community Chat</span>
            <h3 className="font-black text-[#071A33] text-base">WhatsApp Group</h3>
            <span className="text-xs text-emerald-600 font-semibold">Join Official Group &rarr;</span>
          </div>
        </a>

        {/* Telegram Channel */}
        <a 
          href={settings.telegramChannel} 
          target="_blank" 
          rel="noopener noreferrer"
          className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-[#D4AF37] transition flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center group-hover:scale-110 transition flex-shrink-0">
            <Send className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-500 uppercase">Broadcast Channel</span>
            <h3 className="font-black text-[#071A33] text-base">Telegram Updates</h3>
            <span className="text-xs text-sky-600 font-semibold">Follow Channel &rarr;</span>
          </div>
        </a>

        {/* Email Support */}
        <a 
          href={`mailto:${settings.supportEmail}`}
          className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-[#D4AF37] transition flex items-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#071A33]/10 text-[#071A33] flex items-center justify-center group-hover:scale-110 transition flex-shrink-0">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-bold text-gray-500 uppercase">Direct Email</span>
            <h3 className="font-black text-[#071A33] text-base">Support Desk</h3>
            <span className="text-xs text-[#D4AF37] font-semibold">{settings.supportEmail}</span>
          </div>
        </a>

      </div>

      {/* FAQ Section */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
        <h3 className="font-black text-[#071A33] text-xl">Frequently Asked Questions</h3>

        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-2">
              <h4 className="font-bold text-[#071A33] text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#D4AF37]"></span>
                {faq.q}
              </h4>
              <p className="text-xs text-gray-600 pl-4">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
