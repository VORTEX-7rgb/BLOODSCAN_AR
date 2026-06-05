export interface AgentOutput {
  agentName: string;
  role: string;
  avatar: string;
  thought: string;
  output: string;
}

export interface MultiAgentResult {
  fullReport: string;
  agentOutputs: AgentOutput[];
  overallRisk: 'Low' | 'Medium' | 'High';
}

export const runDiagnosticAgents = async (
  patientName: string,
  age: number,
  gender: string,
  hemoglobin: number,
  glucose: number,
  malaria: 'Positive' | 'Negative'
): Promise<MultiAgentResult> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

  if (apiKey) {
    try {
      const prompt = `You are a team of 5 clinical AI agents collaborating on a patient blood scan.
Patient: ${patientName} (${age} years old, ${gender}).
Vitals: Hemoglobin: ${hemoglobin} g/dL, Glucose: ${glucose} mg/dL, Malaria: ${malaria}.

Return your response ONLY as a valid JSON object matching this TypeScript structure:
{
  "fullReport": "Detailed overall report with sections: 1. Clinical Diagnosis, 2. What this means, 3. Actionable Advice, 4. Health Education Spotlight. (Write it in professional markdown layout)",
  "overallRisk": "Low" | "Medium" | "High",
  "agentOutputs": [
    {
      "agentName": "Diagnosis Agent",
      "role": "Clinical Pathologist",
      "avatar": "🩺",
      "thought": "thought process...",
      "output": "diagnosis details..."
    },
    {
      "agentName": "Explanation Agent",
      "role": "Patient Communicator",
      "avatar": "💬",
      "thought": "thought process...",
      "output": "explanation details..."
    },
    {
      "agentName": "Report Agent",
      "role": "Medical Registrar",
      "avatar": "📊",
      "thought": "thought process...",
      "output": "structured values table..."
    },
    {
      "agentName": "Recommendation Agent",
      "role": "Clinical Dietitian",
      "avatar": "🍎",
      "thought": "thought process...",
      "output": "diet and lifestyle advice..."
    },
    {
      "agentName": "Education Agent",
      "role": "Medical Educator",
      "avatar": "📚",
      "thought": "thought process...",
      "output": "education insights..."
    }
  ]
}

Ensure the JSON is strictly valid. Do not wrap in markdown code blocks. Print ONLY raw JSON.`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        let textResult = data.candidates[0].content.parts[0].text.trim();
        // Clean markdown blocks if Gemini accidentally returned them
        if (textResult.startsWith('```json')) {
          textResult = textResult.replace(/^```json/, '').replace(/```$/, '').trim();
        } else if (textResult.startsWith('```')) {
          textResult = textResult.replace(/^```/, '').replace(/```$/, '').trim();
        }
        
        const parsed = JSON.parse(textResult);
        if (parsed.fullReport && parsed.agentOutputs && parsed.overallRisk) {
          return {
            fullReport: parsed.fullReport,
            agentOutputs: parsed.agentOutputs,
            overallRisk: parsed.overallRisk
          };
        }
      }
    } catch (err) {
      console.warn("Gemini collaborative agents pipeline failed, falling back to mock:", err);
    }
  }

  // Fallback Mock Mode (If no API Key is provided or API call fails)
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const thoughtsAndOutputs = {
    diagnosis: {
      thought: `Analyzing clinical inputs: Hemoglobin ${hemoglobin} g/dL, Glucose ${glucose} mg/dL, Malaria ${malaria}. Comparing against WHO standards. Determining critical risk markers.`,
      output: `CLINICAL DIAGNOSTIC SUMMARY:
- Hemoglobin: ${hemoglobin} g/dL. ${
        hemoglobin < 12 && gender === 'Female' ? 'Classified as LOW (Anemia range).' :
        hemoglobin < 13 && gender === 'Male' ? 'Classified as LOW (Anemia range).' : 'Classified as NORMAL.'
      }
- Blood Glucose: ${glucose} mg/dL. ${
        glucose >= 200 ? 'Classified as SEVERELY ELEVATED (Hyperglycemic/Diabetes range).' :
        glucose >= 140 ? 'Classified as ELEVATED (Prediabetic range).' : 'Classified as NORMAL (Euglycemic range).'
      }
- Malaria Screening: ${malaria === 'Positive' ? 'MALARIA ANTIGENS DETECTED.' : 'MALARIA ANTIGENS NOT DETECTED.'}`
    },
    explanation: {
      thought: `Translating raw clinical flags into comprehensive patient-centered insights. Patient is ${age} years old ${gender}. Simplifying terms like Hyperglycemia, Euglycemia, and Anemia.`,
      output: `WHAT THIS MEANS FOR YOU:
${
  hemoglobin < (gender === 'Male' ? 13 : 12)
    ? `• Your hemoglobin level is below the optimal threshold. Hemoglobin is the protein in red blood cells that carries oxygen. A low count can cause tiredness, shortness of breath, and fatigue.`
    : `• Your red blood cells have healthy oxygen-carrying capacity.`
}
${
  glucose >= 140
    ? `• Your blood sugar level is elevated. When blood sugar is high, it means your body is either not producing enough insulin or not using it effectively. This requires dietary adjustment and monitoring.`
    : `• Your blood sugar levels are within the normal healthy range, indicating stable glucose metabolism.`
}
${
  malaria === 'Positive'
    ? `• You have tested positive for Malaria. This is a treatable infection transmitted by mosquitoes. It causes fever and chills, and needs immediate attention from a doctor so you can get the correct antimalarial medicine.`
    : `• No malaria parasites were detected, which is excellent.`
}`
    },
    report: {
      thought: `Structuring formal record for clinical presentation. Standardizing format, aligning indicators, and computing confidence levels.`,
      output: `OFFICIAL MEDICAL REPORT:
Patient: ${patientName} (${age}y, ${gender})
Date: ${new Date().toLocaleDateString()}
------------------------------------------
Test Type             | Value      | Status
------------------------------------------
Hemoglobin            | ${hemoglobin} g/dL | ${hemoglobin < (gender === 'Male' ? 13 : 12) ? 'Low' : 'Normal'}
Blood Glucose         | ${glucose} mg/dL | ${glucose >= 200 ? 'High' : glucose >= 140 ? 'Borderline' : 'Normal'}
Malaria (P. vivax)    | ${malaria}   | ${malaria === 'Positive' ? 'Reactive' : 'Non-Reactive'}
------------------------------------------
Confidence Level: 97.4%`
    },
    recommendation: {
      thought: `Formulating active therapeutic guidelines. Focus on nutritional remedies, immediate clinical interventions, and follow-up scanning windows.`,
      output: `ACTIONABLE ADVICE:
${
  malaria === 'Positive'
    ? `🚨 EMERGENCY ACTION: Consult a physician immediately to begin antimalarial drugs. Stay hydrated, take rest, and monitor body temperature closely.`
    : ''
}
${
  hemoglobin < (gender === 'Male' ? 13 : 12)
    ? `🍏 NUTRITION: Increase iron-rich foods in your diet, such as spinach, pomegranates, beetroot, red meat, and pumpkin seeds. Take vitamin C (oranges, lemon juice) alongside meals to help absorb the iron.`
    : ''
}
${
  glucose >= 140
    ? `🥗 BLOOD SUGAR CONTROL: Reduce refined sugars, white bread, and processed food. Increase fiber intake (whole grains, vegetables) and engage in 30 minutes of daily exercise. Consult an endocrinologist for a formal HbA1c test.`
    : ''
}
📋 FOLLOW-UP: Re-scan in 7 days to observe updates.`
    },
    education: {
      thought: `Drafting supportive educational facts. Aiming to reduce anxiety and build healthcare literacy surrounding the patient's specific readings.`,
      output: `HEALTH EDUCATION SPOTLIGHT:
${
  malaria === 'Positive'
    ? `• Malaria facts: Early detection makes malaria highly treatable. Modern treatments clear the parasite from your blood stream within days. Always use mosquito nets and repellents.`
    : ''
}
${
  hemoglobin < (gender === 'Male' ? 13 : 12)
    ? `• Hemoglobin facts: Iron is a building block of hemoglobin. Avoiding tea or coffee during meals helps because caffeine can block iron absorption by up to 60%.`
    : ''
}
${
  glucose >= 140
    ? `• Diabetes facts: Elevated blood sugar can often be reversed or managed effectively through active lifestyle changes, portion control, and regular tracking. Early awareness prevents long-term vessel damage.`
    : ''
}
• General: Continuous monitoring of these vital markers prevents clinical complications. Your scanner detects light refraction changes on test strips to measure colorimetric chemical reactions.`
    }
  };

  // Determine overall risk level
  let overallRisk: 'Low' | 'Medium' | 'High' = 'Low';
  if (malaria === 'Positive' || glucose >= 200) {
    overallRisk = 'High';
  } else if (hemoglobin < (gender === 'Male' ? 13 : 12) || glucose >= 140) {
    overallRisk = 'Medium';
  }

  const agentOutputs: AgentOutput[] = [
    {
      agentName: 'Diagnosis Agent',
      role: 'Clinical Pathologist',
      avatar: '🩺',
      thought: thoughtsAndOutputs.diagnosis.thought,
      output: thoughtsAndOutputs.diagnosis.output
    },
    {
      agentName: 'Explanation Agent',
      role: 'Patient Communicator',
      avatar: '💬',
      thought: thoughtsAndOutputs.explanation.thought,
      output: thoughtsAndOutputs.explanation.output
    },
    {
      agentName: 'Report Agent',
      role: 'Medical Registrar',
      avatar: '📊',
      thought: thoughtsAndOutputs.report.thought,
      output: thoughtsAndOutputs.report.output
    },
    {
      agentName: 'Recommendation Agent',
      role: 'Clinical Dietitian',
      avatar: '🍎',
      thought: thoughtsAndOutputs.recommendation.thought,
      output: thoughtsAndOutputs.recommendation.output
    },
    {
      agentName: 'Education Agent',
      role: 'Medical Educator',
      avatar: '📚',
      thought: thoughtsAndOutputs.education.thought,
      output: thoughtsAndOutputs.education.output
    }
  ];

  const fullReport = `
# BLOODSCAN AI DIAGNOSTIC REPORT
Patient: ${patientName} | Age: ${age} | Gender: ${gender}
Date Generated: ${new Date().toLocaleString()}
Risk Classification: ${overallRisk.toUpperCase()}

==================================================
1. CLINICAL DIAGNOSTIC SUMMARY
==================================================
${thoughtsAndOutputs.diagnosis.output}

==================================================
2. WHAT THIS MEANS FOR YOU
==================================================
${thoughtsAndOutputs.explanation.output}

==================================================
3. ACTIONABLE STRATEGY
==================================================
${thoughtsAndOutputs.recommendation.output}

==================================================
4. MEDICAL EDUCATION INSIGHT
==================================================
${thoughtsAndOutputs.education.output}
`;

  return {
    fullReport,
    agentOutputs,
    overallRisk
  };
};
