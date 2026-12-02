-- Smart Learning: Estimating Proportions quiz (10 questions). Run after migration_sl_quiz.sql. Safe to re-run.
INSERT INTO sl_questions (id, programme, module_id, qno, question, options) VALUES
('a3149650-e19e-5aab-9872-930744c81373','DG','dg-proportions',1,'The crown angle controls:','["Brilliance", "Dispersion, the fire", "The weight", "The clarity"]'::jsonb),
('ca8de7b2-c26c-5b04-9274-383d0d160333','DG','dg-proportions',2,'Tolkowsky''s ideal crown angle is:','["32°", "34.5°", "37°", "40.75°"]'::jsonb),
('445e12f6-adf3-5f43-b5f0-854a5d31b401','DG','dg-proportions',3,'A crown angle of 31° or less is called:','["Shallow", "Normal", "Steep", "Ideal"]'::jsonb),
('217eb553-3267-504f-9b57-9f210c3d4a08','DG','dg-proportions',4,'In the profile method, you read:','["One bezel only", "All eight bezel facets and average them", "Only the table", "Only the pavilion"]'::jsonb),
('0a1a6bac-d051-5f19-82c0-1bda843aaf51','DG','dg-proportions',5,'If the largest and smallest crown-angle readings differ by 3° or more, you write:','["Nothing", "Crn Ang Var in the symmetry section", "Girdle variation", "Table variation"]'::jsonb),
('3d951689-7209-5fcb-b1fe-468fb87d0c7d','DG','dg-proportions',6,'A table with a straight edge is about:','["53%", "61–62%", "67%", "70%"]'::jsonb),
('5581a72b-b5b1-5945-8724-c54869e02177','DG','dg-proportions',7,'A table that bows out (convex) is:','["Under 61%", "Over 62%", "Exactly 55%", "Always 53%"]'::jsonb),
('38c3c270-f6ce-51a9-a068-92d49dbe715a','DG','dg-proportions',8,'Crown height % is worked out from:','["The girdle and culet", "The crown angle and the table", "The pavilion angle only", "The weight"]'::jsonb),
('11f865e0-2c30-5969-86ad-aa3277e06e4f','DG','dg-proportions',9,'A pavilion that is too shallow gives:','["A nail head", "A fish eye: grey and watery", "A perfect stone", "A dark centre"]'::jsonb),
('275685a6-ea9c-5b5b-8561-9d82e943a7d1','DG','dg-proportions',10,'Normal pavilion depth is about:','["39–41%", "42–45%", "46–49%", "50–55%"]'::jsonb)
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question, options = EXCLUDED.options, active = TRUE;
INSERT INTO sl_answer_keys (question_id, correct) VALUES
('a3149650-e19e-5aab-9872-930744c81373',1),
('ca8de7b2-c26c-5b04-9274-383d0d160333',1),
('445e12f6-adf3-5f43-b5f0-854a5d31b401',0),
('217eb553-3267-504f-9b57-9f210c3d4a08',1),
('0a1a6bac-d051-5f19-82c0-1bda843aaf51',1),
('3d951689-7209-5fcb-b1fe-468fb87d0c7d',1),
('5581a72b-b5b1-5945-8724-c54869e02177',1),
('38c3c270-f6ce-51a9-a068-92d49dbe715a',1),
('11f865e0-2c30-5969-86ad-aa3277e06e4f',1),
('275685a6-ea9c-5b5b-8561-9d82e943a7d1',1)
ON CONFLICT (question_id) DO UPDATE SET correct = EXCLUDED.correct;
